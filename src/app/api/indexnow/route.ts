import { NextResponse } from "next/server";
import { clientIp, crossSite, makeLimiter } from "@/lib/intake";

/* ──────────────────────────────────────────────────────────────────────
 *  POST /api/indexnow
 *  Pings Bing/Yandex/Seznam IndexNow API to notify of updated URLs.
 *  Called manually or via a webhook after content deploys.
 *
 *  Body: { urls: string[] }  (optional — defaults to all sitemap pages)
 * ────────────────────────────────────────────────────────────────────── */

const INDEX_NOW_KEY = "offramp2026indexnow";
const HOST = "https://offrampgold.com";

const SITEMAP_URLS = [
  "/", "/sell", "/how-it-works", "/gold-calculator", "/gold-to-bitcoin",
  "/gold-price", "/get-kit", "/buy-gold", "/sell-jewelry", "/sell-coins",
  "/sell-dental-gold",
  "/calculators/14k", "/calculators/10k", "/calculators/18k",
  "/calculators/scrap", "/calculators/dental", "/calculators/pawn-comparison",
  "/calculators/silver", "/calculators/junk-silver",
  "/prices/10k-gold-price-per-gram", "/prices/14k-gold-price-per-gram",
  "/prices/18k-gold-price-per-gram",
  "/guide/bitcoin-vs-gold",
  "/guide/how-to-sell-gold-jewelry",
  "/guide/sell-inherited-gold", "/guide/how-to-sell-scrap-gold",
  "/guide/pawn-shop-gold-prices",
  "/guide/digital-gold",
  "/guide/money-printing", "/guide/currency-debasement",
  "/guide/store-of-value", "/guide/hard-money", "/guide/gold-standard",
];

const MAX_URLS = 200;
// One address may ask twice a minute; this route calls another service with our key.
const limited = makeLimiter(2);

export async function POST(request: Request) {
  if (crossSite(request)) {
    return NextResponse.json({ error: "Not allowed from another site" }, { status: 403 });
  }
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let urls: unknown = SITEMAP_URLS;
  try {
    const body = await request.json();
    if (Array.isArray(body?.urls)) urls = body.urls;
  } catch {
    // no body: ping the default list
  }

  // Only this site's own pages, as paths or full offrampgold.com addresses.
  const fullUrls = (urls as unknown[])
    .slice(0, MAX_URLS)
    .filter((u): u is string => typeof u === "string" && u.length <= 300)
    .map((u) => (u.startsWith(`${HOST}/`) || u === HOST ? u : u.startsWith("/") && !u.startsWith("//") ? `${HOST}${u}` : ""))
    .filter(Boolean);
  if (fullUrls.length === 0) {
    return NextResponse.json({ error: "No offrampgold.com URLs to submit" }, { status: 400 });
  }

  const payload = {
    host: "offrampgold.com",
    key: INDEX_NOW_KEY,
    keyLocation: `${HOST}/${INDEX_NOW_KEY}.txt`,
    urlList: fullUrls,
  };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });

    return NextResponse.json({
      status: res.status,
      ok: res.ok,
      urlCount: fullUrls.length,
    });
  } catch (err) {
    console.error("IndexNow ping failed:", err);
    return NextResponse.json({ error: "IndexNow ping failed" }, { status: 502 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: "POST to this endpoint to ping IndexNow. Body: { urls: string[] }",
    key: INDEX_NOW_KEY,
  });
}
