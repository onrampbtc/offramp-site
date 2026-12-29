import { NextResponse } from "next/server";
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

// POST /api/kit-request — free insured kit request (US only).
// Every submission is stored; obvious probes are tagged spam and never
// emailed. Real requests alert the owner and get an acknowledgment.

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
  const address = str(body.address, 160);
  const city = str(body.city, 80);
  const state = usState(body.state);
  const zip = usZip(body.zip);

  if (!firstName || !lastName || !address || !city) {
    return NextResponse.json({ error: "Please fill in your name and full address." }, { status: 400 });
  }
  if (!email) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!state || !zip) {
    return NextResponse.json(
      { error: "Kits ship to US addresses only. Please check your state and 5-digit ZIP." },
      { status: 400 }
    );
  }

  const spam: SpamReason = honeypotTripped(body) ? "honeypot" : emailSpamReason(email);

  const payload = {
    firstName,
    lastName,
    phone: parsePhone(body.phone),
    address,
    city,
    state,
    zip,
    goldType: str(body.goldType, 80),
    estimatedWeight: str(body.estimatedWeight, 60),
    paymentPreference: str(body.paymentPreference, 20),
    notes: text(body.notes, 1500),
  };

  await recordIntake("kit-request", email, payload, {
    spam,
    zip,
    firstName,
    acknowledge: true,
    summary: `${firstName} · ${city}, ${state}${payload.goldType ? ` · ${payload.goldType}` : ""}`,
  });

  if (!spam) {
    // HubSpot leg stays dormant until a NEW Offramp-only token exists (never the Onramp portal).
    const crm = await upsertContact({
      email,
      firstname: firstName,
      lastname: lastName,
      address,
      city,
      state,
      zip,
      gold_type: payload.goldType,
      payment_preference: payload.paymentPreference,
      lead_source: "offramp-kit-request",
    });
    if (!crm.ok) console.error("Kit request CRM upsert failed:", crm.error);
  }

  return NextResponse.json({ success: true });
}
