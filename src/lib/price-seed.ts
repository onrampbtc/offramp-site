/*
  Server-side price seed for first paint and crawlers.

  Before this, every page server-rendered a hardcoded fallback until the
  browser fetched prices, so crawlers read a price about 19% wrong. Now the
  layout seeds the latest stored spot (daily cron, spot_prices) or CoinGecko,
  cached for an hour. A missing second price (btcPrice, kept for old callers)
  no longer throws away a good gold price.
*/

export interface PriceSeed {
  goldPerOz: number;
  btcPrice: number;
  asOf: string;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function getPriceSeed(): Promise<PriceSeed | null> {
  try {
    const r = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=pax-gold,bitcoin&vs_currencies=usd",
      { next: { revalidate: 3600 } }
    );
    if (r.ok) {
      const d = (await r.json()) as { "pax-gold"?: { usd?: number }; bitcoin?: { usd?: number } };
      const g = d["pax-gold"]?.usd ?? 0;
      const b = d.bitcoin?.usd ?? 0;
      if (g > 0) return { goldPerOz: g, btcPrice: b, asOf: new Date().toISOString() };
    }
  } catch {
    /* fall through to the stored daily snapshot */
  }
  if (url && key) {
    try {
      const r = await fetch(`${url}/rest/v1/spot_prices?select=ts,gold_usd_oz,btc_usd&order=ts.desc&limit=1`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 3600 },
      });
      if (r.ok) {
        const [row] = (await r.json()) as { ts: string; gold_usd_oz: number; btc_usd: number | null }[];
        if (row?.gold_usd_oz) {
          return { goldPerOz: Number(row.gold_usd_oz), btcPrice: Number(row.btc_usd ?? 0), asOf: row.ts };
        }
      }
    } catch {
      /* no seed */
    }
  }
  return null;
}
