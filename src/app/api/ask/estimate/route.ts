import { NextResponse } from "next/server";
import {
  estimateItem,
  getSpot,
  isValidKarat,
  isValidKind,
  normalizeBrand,
  type AskItemInput,
} from "@/lib/ask";
import { insertRow, isSupabaseConfigured } from "@/lib/supabase";
import { clientIp, crossSite, isObject, makeLimiter, str, uuid } from "@/lib/intake";

// POST /api/ask/estimate — provisional ranges for a set of pieces.
// No auth; creates an assistant_sessions row on first call and returns its
// id so the client can thread the session through /api/ask/lead.
// Every number returned is provisional — the recorded assay sets the price.

export const dynamic = "force-dynamic";

// Each first call writes a session row, so one address gets a bounded number.
// The page re-estimates as pieces are edited: 40 a minute is far above real use.
const limited = makeLimiter(40);

interface EstimateBody {
  items?: unknown;
  sessionId?: unknown;
  brand?: unknown;
  zip?: unknown;
}

export async function POST(request: Request) {
  if (crossSite(request)) {
    return NextResponse.json({ error: "Not allowed from another site" }, { status: 403 });
  }
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests — try again in a minute" }, { status: 429 });
  }
  let body: EstimateBody;
  try {
    body = (await request.json()) as EstimateBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isObject(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "items[] is required" }, { status: 400 });
  }
  if (body.items.length > 50) {
    return NextResponse.json({ error: "Too many items (max 50)" }, { status: 400 });
  }

  const items: AskItemInput[] = [];
  for (const raw of body.items) {
    const it = raw as { kind?: unknown; karat?: unknown; grams?: unknown };
    if (!isValidKind(it.kind) || !isValidKarat(it.karat)) {
      return NextResponse.json(
        { error: "Each item needs a valid kind and karat" },
        { status: 400 }
      );
    }
    const grams =
      typeof it.grams === "number" && isFinite(it.grams) && it.grams > 0 && it.grams < 100000
        ? it.grams
        : null;
    items.push({ kind: it.kind, karat: it.karat, grams });
  }

  const { spot, asOf, source } = await getSpot();
  // A daily feed that has missed three days is not a price to quote from.
  const stale = Date.now() - Date.parse(asOf) > 72 * 3600 * 1000;
  if (!spot || stale) {
    return NextResponse.json(
      { error: "Spot price unavailable right now" },
      { status: 503 }
    );
  }

  const ranges = items.map((item) => {
    const r = estimateItem(item, spot);
    return {
      kind: item.kind,
      karat: item.karat,
      grams: item.grams,
      gramsAssumed: item.grams == null ? { low: r.gramsLow, high: r.gramsHigh } : null,
      low: Math.round(r.low * 100) / 100,
      high: Math.round(r.high * 100) / 100,
      melt: { low: Math.round(r.meltLow * 100) / 100, high: Math.round(r.meltHigh * 100) / 100 },
    };
  });
  const total = {
    low: Math.round(ranges.reduce((s, r) => s + r.low, 0) * 100) / 100,
    high: Math.round(ranges.reduce((s, r) => s + r.high, 0) * 100) / 100,
  };
  const meltTotal = {
    low: Math.round(ranges.reduce((s, r) => s + r.melt.low, 0) * 100) / 100,
    high: Math.round(ranges.reduce((s, r) => s + r.melt.high, 0) * 100) / 100,
  };

  // Session bookkeeping (source_property from ?brand= or body.brand).
  let sessionId = uuid(body.sessionId) || null;
  if (isSupabaseConfigured() && !sessionId) {
    const brandParam =
      new URL(request.url).searchParams.get("brand") ??
      (typeof body.brand === "string" ? body.brand : null);
    const sourceProperty = normalizeBrand(brandParam);
    const created = await insertRow("assistant_sessions", {
      source_property: sourceProperty,
      referrer: str(request.headers.get("referer"), 300) || null,
      zip: str(body.zip, 10) || null,
    });
    if (created.ok && created.data && created.data.length > 0) {
      sessionId = String(created.data[0].id);
    }
  }

  return NextResponse.json({
    sessionId,
    spot,
    spotAsOf: asOf,
    spotSource: source,
    items: ranges,
    total,
    meltTotal,
    disclaimer:
      "Provisional — your final price comes from the recorded assay.",
  });
}
