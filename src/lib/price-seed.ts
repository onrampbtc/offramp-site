/*
  The one gold price for the whole site.

  Every figure (home, calculators, guides, the panel, the ledger) comes from
  the daily price the cron stores in spot_prices, shown with its date. Two
  sources used to disagree by a few dollars, so the same ring had two values.
  CoinGecko is read only when there is no stored price, or it's three days old.
  btcPrice is kept for old callers; no page shows it.
*/

export interface PriceSeed {
  goldPerOz: number;
  btcPrice: number;
  asOf: string;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STALE_MS = 3 * 24 * 60 * 60 * 1000;

async function stored(revalidate: number): Promise<PriceSeed | null> {
  if (!url || !key) return null;
  try {
    const r = await fetch(`${url}/rest/v1/spot_prices?select=ts,gold_usd_oz,btc_usd&order=ts.desc&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate },
    });
    if (!r.ok) return null;
    const [row] = (await r.json()) as { ts: string; gold_usd_oz: number; btc_usd: number | null }[];
    if (!(Number(row?.gold_usd_oz) > 0)) return null;
    return { goldPerOz: Number(row.gold_usd_oz), btcPrice: Number(row.btc_usd ?? 0), asOf: row.ts };
  } catch {
    return null;
  }
}

async function market(): Promise<PriceSeed | null> {
  try {
    const r = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=pax-gold,bitcoin&vs_currencies=usd", {
      next: { revalidate: 3600 },
    });
    if (!r.ok) return null;
    const d = (await r.json()) as { "pax-gold"?: { usd?: number }; bitcoin?: { usd?: number } };
    const goldPerOz = d["pax-gold"]?.usd ?? 0;
    return goldPerOz > 0 ? { goldPerOz, btcPrice: d.bitcoin?.usd ?? 0, asOf: new Date().toISOString() } : null;
  } catch {
    return null;
  }
}

export async function getPriceSeed(revalidate = 300): Promise<PriceSeed | null> {
  const daily = await stored(revalidate);
  if (daily && Date.now() - Date.parse(daily.asOf) < STALE_MS) return daily;
  return (await market()) ?? daily;
}
