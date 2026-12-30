import { NextResponse } from "next/server";
import { getPriceSeed } from "@/lib/price-seed";

/*
  GET /api/prices: the site's gold price per troy ounce, with the time it was
  recorded. Also read by the embedded calculator on other people's sites.
  btcPrice stays in the shape for old callers; no Offramp page shows it.
*/
export async function GET() {
  const p = await getPriceSeed(60);
  return NextResponse.json(
    { goldPerOz: p?.goldPerOz ?? 0, btcPrice: p?.btcPrice ?? 0, timestamp: p ? Date.parse(p.asOf) : 0 },
    { headers: { "Cache-Control": p ? "public, s-maxage=60, stale-while-revalidate=300" : "no-store" } }
  );
}
