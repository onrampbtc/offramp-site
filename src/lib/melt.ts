import { getPriceSeed } from "@/lib/price-seed";

/*
  The arithmetic behind every worked example on the content pages.

  gold content = grams × karat/24 ÷ 31.1035 × price per troy ounce

  Karat fractions are exact (14K is 14/24), so an example on one page always
  matches the calculator on another. 24K is priced at .999, the usual stamp.
*/

export const GRAMS_PER_TROY_OZ = 31.1035;
export const GRAMS_PER_DWT = GRAMS_PER_TROY_OZ / 20;

export const purityOf = (karat: number) => (karat >= 24 ? 0.999 : karat / 24);

export const usd = (n: number, digits = 2) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export interface PriceBasis {
  /** US dollars per troy ounce of pure gold */
  spot: number;
  /** US dollars per gram of pure gold */
  perGram: number;
  /** e.g. "December 29, 2026" */
  date: string;
  /** "Gold price used: $3,574.25 a troy ounce, December 29, 2026." */
  line: string;
  /** value of the gold in this many grams of this karat */
  melt: (grams: number, karat: number) => number;
}

/** Today's price with its date, or null. Pages show no dollar figure when it's null. */
export async function getPriceBasis(): Promise<PriceBasis | null> {
  const seed = await getPriceSeed();
  if (!seed || !(seed.goldPerOz > 0)) return null;
  const spot = seed.goldPerOz;
  const perGram = spot / GRAMS_PER_TROY_OZ;
  const date = new Date(seed.asOf).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Chicago",
  });
  return {
    spot,
    perGram,
    date,
    line: `Gold price used: ${usd(spot)} a troy ounce, ${date}.`,
    melt: (grams, karat) => grams * purityOf(karat) * perGram,
  };
}
