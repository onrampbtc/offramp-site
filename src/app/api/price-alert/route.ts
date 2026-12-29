import { NextResponse } from "next/server";
import { recordIntake } from "@/lib/notify";
import { getSpot } from "@/lib/ask";
import { clientIp, crossSite, email as parseEmail, emailSpamReason, honeypotTripped, isObject, makeLimiter } from "@/lib/intake";

// POST /api/price-alert — "Email me when gold reaches $X."
// The capture-now, convert-on-the-rebound tool for sellers who would rather
// wait (gold is well below its Jan 2026 record). Stored as a lead with
// intake "price-alert"; /api/cron/daily emails the person once spot crosses
// their target.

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
  const target = typeof body.target === "number" ? body.target : Number(body.target);
  if (!email) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  if (!isFinite(target) || target < 1000 || target > 20000) {
    return NextResponse.json({ error: "Pick a gold price between $1,000 and $20,000 an ounce." }, { status: 400 });
  }

  const { spot } = await getSpot();
  const spam = honeypotTripped(body) ? "honeypot" : emailSpamReason(email);
  await recordIntake(
    "price-alert",
    email,
    { target: Math.round(target), spotAtSignup: spot ? Math.round(spot) : null, consentMarketing: true },
    { spam, summary: `alert at $${Math.round(target).toLocaleString()}/oz` }
  );
  return NextResponse.json({ success: true });
}
