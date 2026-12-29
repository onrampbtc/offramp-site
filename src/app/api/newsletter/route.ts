import { NextResponse } from "next/server";
import { upsertContact } from "@/lib/hubspot";
import { recordIntake } from "@/lib/notify";
import { clientIp, crossSite, email as parseEmail, emailSpamReason, honeypotTripped, isObject, makeLimiter, str } from "@/lib/intake";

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

  const email = parseEmail(body.email);
  if (!email) {
    return NextResponse.json({ error: "Valid email address required" }, { status: 400 });
  }
  const source = str(body.source, 40) || "newsletter";
  const spam = honeypotTripped(body) ? "honeypot" : emailSpamReason(email);

  await recordIntake(source === "family-vault-waitlist" ? "ledger-waitlist" : "newsletter", email, { source }, { spam });

  if (!spam) {
    const crm = await upsertContact({ email, lead_source: "offramp-newsletter" });
    if (!crm.ok) console.error("Newsletter CRM upsert failed:", crm.error);
  }
  return NextResponse.json({ success: true });
}
