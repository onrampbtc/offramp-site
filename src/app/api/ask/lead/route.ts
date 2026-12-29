import { NextResponse } from "next/server";
import {
  estimateItem,
  getSpot,
  isValidKarat,
  isValidKind,
  normalizeBrand,
  type AskItemInput,
} from "@/lib/ask";
import { insertRow, updateRows, isSupabaseConfigured } from "@/lib/supabase";
import { emailIntake, intakeHold, markDelivered } from "@/lib/notify";
import { sendToHubSpot } from "@/lib/hubspot";
import {
  clientIp,
  crossSite,
  email as parseEmail,
  emailSpamReason,
  honeypotTripped,
  isObject,
  makeLimiter,
  maskEmail,
  pagePath,
  str,
  uuid,
} from "@/lib/intake";

// POST /api/ask/lead — email capture at the completion block of /ask.
// Inserts a leads row + lead_items (with spot_at_estimate) + an ask_events
// 'estimate' row; links the assistant_session when a sessionId is provided.

export const dynamic = "force-dynamic";

// Per-IP rate limit keyed on the platform-set client IP (not spoofable XFF).
const rateLimited = makeLimiter(5);

interface LeadBody {
  email?: unknown;
  consentMarketing?: unknown;
  sessionId?: unknown;
  items?: unknown;
  zip?: unknown;
  brand?: unknown;
  page?: unknown;
}

export async function POST(request: Request) {
  if (crossSite(request)) {
    return NextResponse.json({ error: "Please send this from offrampgold.com." }, { status: 403 });
  }
  if (rateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "Too many requests — try again in a minute" },
      { status: 429 }
    );
  }

  let body: LeadBody;
  try {
    body = (await request.json()) as LeadBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isObject(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Same parser as every other form: no quotes, brackets, commas or control
  // characters, so the address is safe in a mailto: link and a Reply-To header.
  const email = parseEmail(body.email);
  if (!email) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }
  const consentMarketing = body.consentMarketing === true;
  const spam = honeypotTripped(body as Record<string, unknown>) ? "honeypot" : emailSpamReason(email);
  const receivedAt = new Date().toISOString();

  const items: AskItemInput[] = [];
  if (Array.isArray(body.items)) {
    for (const raw of body.items.slice(0, 50)) {
      const it = raw as { kind?: unknown; karat?: unknown; grams?: unknown };
      if (!isValidKind(it.kind) || !isValidKarat(it.karat)) continue;
      const grams =
        typeof it.grams === "number" && isFinite(it.grams) && it.grams > 0 && it.grams < 100000
          ? it.grams
          : null;
      items.push({ kind: it.kind, karat: it.karat, grams });
    }
  }

  if (!isSupabaseConfigured()) {
    // Graceful degradation, same posture as the HubSpot wiring.
    console.log("Ask lead received (Supabase not configured):", {
      email: maskEmail(email),
      consentMarketing,
      items: items.length,
    });
    return NextResponse.json({ success: true, skipped: true });
  }

  const sourceProperty = normalizeBrand(body.brand);
  // The page the visitor was on when they saved (path only, set by the panel).
  const page = pagePath(body.page) || null;
  // Too many alerts already, or this address keeps writing: save, don't alert.
  const { held } = spam ? { held: null } : await intakeHold(email);
  const hints = {
    intake: "ask-lead",
    received_at: receivedAt,
    status: "new",
    spam,
    items: items.length,
    page,
    ...(held ? { held } : {}),
  };

  const lead = await insertRow("leads", {
    email,
    consent_marketing: consentMarketing,
    consent_at: consentMarketing ? new Date().toISOString() : null,
    source_property: sourceProperty,
    zip: str(body.zip, 10) || null,
    persona_hints: hints,
  });
  if (!lead.ok || !lead.data || lead.data.length === 0) {
    console.error("Ask lead insert failed:", lead.status);
    return NextResponse.json({ error: "Could not save your breakdown" }, { status: 500 });
  }
  const leadId = String(lead.data[0].id);

  // Per-item rows with the spot they were priced at. Ids are returned in
  // input order so the client can attach photos post-save (/api/ask/photo).
  const itemIds: (string | null)[] = [];
  if (items.length > 0) {
    const { spot } = await getSpot();
    const rows = items.map((item) => {
      const r = spot ? estimateItem(item, spot) : null;
      return {
        lead_id: leadId,
        kind: item.kind,
        karat: item.karat,
        est_grams: item.grams,
        provisional_low: r ? Math.round(r.low * 100) / 100 : null,
        provisional_high: r ? Math.round(r.high * 100) / 100 : null,
        spot_at_estimate: spot || null,
      };
    });
    for (const row of rows) {
      const ins = await insertRow("lead_items", row);
      if (!ins.ok) console.error("lead_items insert failed:", ins.status);
      itemIds.push(ins.ok && ins.data?.[0] ? String(ins.data[0].id) : null);
    }
  }

  await insertRow("ask_events", {
    lead_id: leadId,
    type: "estimate",
    meta: { items: items.length, source_property: sourceProperty },
  });

  // Thread the email back onto the assistant session.
  const sessionId = uuid(body.sessionId);
  if (sessionId) {
    await updateRows("assistant_sessions", `id=eq.${sessionId}`, {
      email_id: leadId,
    });
  }

  // Notify the owner (persistence done above; email leg env-gated; spam never emailed).
  if (!spam && held) {
    console.warn(`Ask lead saved without an alert (held: ${held}): ${maskEmail(email)}. See /admin.`);
  }
  if (!spam && !held) {
    const { spot } = await getSpot();
    const pieces = items.map((it) => {
      const r = spot ? estimateItem(it, spot) : null;
      return `${it.karat} ${it.kind}${it.grams ? ` ${it.grams}g` : ""}${r ? ` ~$${Math.round(r.low)}-${Math.round(r.high)}` : ""}`;
    });
    const emailed = await emailIntake("ask-lead", {
      email,
      pieces: pieces.join("; "),
      zip: str(body.zip, 10),
      sourceProperty,
      leadId,
    });
    const inHubSpot = await sendToHubSpot(
      "ask-lead",
      email,
      { pieces: pieces.join("; "), zip: str(body.zip, 10), page: page ?? "" },
      { site: sourceProperty, leadId }
    );
    await markDelivered(leadId, hints, emailed, inHubSpot);
  }

  return NextResponse.json({ success: true, leadId, itemIds });
}
