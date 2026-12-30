import { NextResponse } from "next/server";
import { visionRead, isLlmConfigured } from "@/lib/ask/llm";
import { insertRow, isSupabaseConfigured } from "@/lib/supabase";
import { addModelSpend, clientIp, crossSite, isObject, makeLimiter, overModelBudget, uuid } from "@/lib/intake";

/*
  POST /api/ask/vision — hallmark/karat reading from a photo.
  The model reads metal (kind, stamp, karat, size hint) and NEVER prices —
  pricing stays in src/lib/ask.ts math. The client pre-fills the piece form;
  the seller always confirms/adjusts (Phase A law). Photos are not persisted:
  the base64 is passed through to the model and dropped.

  Each call costs money, so it is limited three ways: other sites can't post
  here from a visitor's browser, one address gets a handful of reads a minute
  and a few dozen an hour, and all model calls together stop at the daily cap
  (see overModelBudget in src/lib/intake.ts). Every read's cost is logged so
  the cap can see it.
*/

export const dynamic = "force-dynamic";

const MAX_IMAGE_CHARS = 2_000_000; // ~1.5 MB decoded; the client sends a ~1024px jpeg
const MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);

const perMinute = makeLimiter(8);
const perHour = makeLimiter(40, 60 * 60 * 1000);

const RESTING = "Photo reading is resting for now. Enter the karat and weight by hand, or call or text (512) 983-5997.";

export async function POST(request: Request) {
  if (!isLlmConfigured()) {
    return NextResponse.json({ error: "vision not yet enabled" }, { status: 501 });
  }
  if (crossSite(request)) {
    return NextResponse.json({ error: "Not allowed from another site" }, { status: 403 });
  }
  const ip = clientIp(request);
  if (perMinute(ip) || perHour(ip)) {
    return NextResponse.json({ error: "Too many photos at once. Try again in a few minutes." }, { status: 429 });
  }

  let body: { imageBase64?: unknown; mediaType?: unknown; sessionId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  if (!isObject(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { imageBase64, mediaType } = body;
  if (!imageBase64 || typeof imageBase64 !== "string") {
    return NextResponse.json({ error: "imageBase64 required" }, { status: 400 });
  }
  if (imageBase64.length > MAX_IMAGE_CHARS) {
    return NextResponse.json({ error: "That photo is too large. Try one under 1.5 MB." }, { status: 413 });
  }
  if (typeof mediaType !== "string" || !MEDIA_TYPES.has(mediaType)) {
    return NextResponse.json({ error: "unsupported mediaType" }, { status: 400 });
  }
  // Strip a data: prefix if the client sent a full data URL.
  const b64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    return NextResponse.json({ error: "imageBase64 is not base64" }, { status: 400 });
  }

  if (await overModelBudget()) {
    console.warn("vision: daily model budget reached, not calling the model");
    return NextResponse.json({ error: RESTING }, { status: 503 });
  }

  try {
    const { read, model, inputTokens, outputTokens } = await visionRead(b64, mediaType);

    // Cost at Haiku 4.5 list rates. Awaited, and written even without a
    // session, because the daily cap is added up from these rows.
    const costCents = Math.round(((inputTokens / 1e6) * 100 + (outputTokens / 1e6) * 500) * 1000) / 1000;
    addModelSpend(costCents);
    if (isSupabaseConfigured()) {
      const row = {
        role: "assistant",
        skill: "value",
        text: JSON.stringify(read),
        confidence: read.confidence,
        cost_cents: costCents,
      };
      const sessionId = uuid(body.sessionId) || null;
      try {
        const saved = await insertRow("assistant_messages", { ...row, session_id: sessionId });
        // An id that isn't a real session fails the foreign key: log the cost anyway.
        if (!saved.ok && sessionId) await insertRow("assistant_messages", { ...row, session_id: null });
      } catch (e) {
        console.error("vision: cost row not saved:", e);
      }
    }

    return NextResponse.json({ read, model });
  } catch (e) {
    console.error("vision failed:", e);
    return NextResponse.json({ error: "vision unavailable" }, { status: 502 });
  }
}
