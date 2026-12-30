import { NextResponse } from "next/server";
import { BUYING_OPEN } from "@/lib/business";
import { upsertContact } from "@/lib/hubspot";
import { recordIntake } from "@/lib/notify";
import {
  clientIp,
  crossSite,
  email as parseEmail,
  emailSpamReason,
  honeypotTripped,
  isObject,
  makeLimiter,
  phone as parsePhone,
  str,
  text,
  usState,
  usZip,
  type SpamReason,
} from "@/lib/intake";

/*
  POST /api/kit-request

  While BUYING_OPEN is false this is a waiting list. It never creates a kit
  order, whatever the browser sends: a name, an email and what the person has
  are saved through the same lead pipeline, marked request: "waiting-list",
  and a street address is not kept even if one is posted.

  When buying opens it takes a full US address and records an order, as
  before. Obvious probes are stored as spam and never emailed.
*/

export const dynamic = "force-dynamic";

const limited = makeLimiter(5);

export async function POST(request: Request) {
  if (crossSite(request)) {
    return NextResponse.json({ error: "Please send this from offrampgold.com." }, { status: 403 });
  }
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!isObject(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const firstName = str(body.firstName, 60);
  const lastName = str(body.lastName, 60);
  const email = parseEmail(body.email);
  const zip = usZip(body.zip);

  if (!firstName) {
    return NextResponse.json({ error: "Please tell us your name." }, { status: 400 });
  }
  if (!email) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const spam: SpamReason = honeypotTripped(body) ? "honeypot" : emailSpamReason(email);
  const about = {
    firstName,
    lastName,
    phone: parsePhone(body.phone),
    zip,
    goldType: str(body.goldType, 80),
    estimatedWeight: str(body.estimatedWeight, 60),
    notes: text(body.notes, 1500),
  };

  if (!BUYING_OPEN) {
    await recordIntake("kit-request", email, { request: "waiting-list", ...about }, {
      spam,
      zip: zip || null,
      firstName,
      acknowledge: true,
      summary: `waiting list: ${firstName}${about.goldType ? `, ${about.goldType}` : ""}`,
    });
    return NextResponse.json({
      success: true,
      order: false,
      status: "waiting-list",
      message:
        "You're on the waiting list. We aren't buying gold yet, so please don't send anything. A person will reply, and we'll write when mail-in opens.",
    });
  }

  const address = str(body.address, 160);
  const city = str(body.city, 80);
  const state = usState(body.state);
  if (!lastName || !address || !city) {
    return NextResponse.json({ error: "Please fill in your name and full address." }, { status: 400 });
  }
  if (!state || !zip) {
    return NextResponse.json(
      { error: "Mail-in is for US addresses only. Please check your state and 5-digit ZIP." },
      { status: 400 }
    );
  }

  await recordIntake("kit-request", email, { request: "order", ...about, address, city, state }, {
    spam,
    zip,
    firstName,
    acknowledge: true,
    summary: `${firstName} · ${city}, ${state}${about.goldType ? ` · ${about.goldType}` : ""}`,
  });

  if (!spam) {
    // HubSpot leg stays dormant until an Offramp-only token exists.
    const crm = await upsertContact({
      email,
      firstname: firstName,
      lastname: lastName,
      address,
      city,
      state,
      zip,
      gold_type: about.goldType,
      lead_source: "offramp-kit-request",
    });
    if (!crm.ok) console.error("Kit request CRM upsert failed:", crm.error);
  }

  return NextResponse.json({ success: true, order: true, status: "order" });
}
