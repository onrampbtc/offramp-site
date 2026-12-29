/*
  Silver spot for the silver calculators. gold-api.com (keyless) first, then
  CoinGecko's silver-backed KAG token, which tracks spot closely.
  Returns null rather than a guess: the page says "price unavailable".
*/

export interface SilverSpot {
  usdPerOz: number;
  asOf: string;
}

const sane = (n: number) => Number.isFinite(n) && n > 5 && n < 500;

export async function getSilverSpot(): Promise<SilverSpot | null> {
  try {
    const r = await fetch("https://api.gold-api.com/price/XAG", { next: { revalidate: 1800 } });
    if (r.ok) {
      const d = (await r.json()) as { price?: number; updatedAt?: string };
      if (sane(Number(d.price))) {
        return { usdPerOz: Number(d.price), asOf: d.updatedAt ?? new Date().toISOString() };
      }
    }
  } catch {
    /* try the fallback */
  }
  try {
    const r = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=kinesis-silver&vs_currencies=usd",
      { next: { revalidate: 1800 } }
    );
    const d = (await r.json()) as { "kinesis-silver"?: { usd?: number } };
    const usd = Number(d["kinesis-silver"]?.usd);
    if (sane(usd)) return { usdPerOz: usd, asOf: new Date().toISOString() };
  } catch {
    /* no price */
  }
  return null;
}

export const GRAMS_PER_OZT = 31.1035;

export const SILVER_PURITIES = [
  { slug: "sterling", label: "Sterling (925)", purity: 0.925 },
  { slug: "coin", label: "Coin silver (900)", purity: 0.9 },
  { slug: "800", label: "European 800", purity: 0.8 },
  { slug: "britannia", label: "Britannia (958)", purity: 0.958 },
  { slug: "fine", label: "Fine silver (999)", purity: 0.999 },
] as const;

/* Actual silver weight as minted, in troy ounces: gross grams x fineness / 31.1035. */
export const US_SILVER_COINS = [
  { name: "Dime, 1964 and earlier", spec: "2.50 g, 90%", asw: (2.5 * 0.9) / GRAMS_PER_OZT },
  { name: "Quarter, 1964 and earlier", spec: "6.25 g, 90%", asw: (6.25 * 0.9) / GRAMS_PER_OZT },
  { name: "Half dollar, 1964 and earlier", spec: "12.50 g, 90%", asw: (12.5 * 0.9) / GRAMS_PER_OZT },
  { name: "Morgan or Peace dollar", spec: "26.73 g, 90%", asw: (26.73 * 0.9) / GRAMS_PER_OZT },
  { name: "Kennedy half, 1965 to 1970", spec: "11.50 g, 40%", asw: (11.5 * 0.4) / GRAMS_PER_OZT },
  { name: "War nickel, 1942 to 1945 (large mint mark)", spec: "5.00 g, 35%", asw: (5 * 0.35) / GRAMS_PER_OZT },
] as const;

/* 90% silver holds 0.7234 oz per $1 face as minted; 0.715 is the trade convention for worn coins. */
export const JUNK_OZ_PER_DOLLAR = 0.715;
