// Ask Offramp: shared valuation math and the daily price.
//
// Gold content = grams × purity × price ÷ 31.1035. Purity is the exact karat
// fraction (14K = 14/24), the same as on every calculator and content page.
//
// While BUYING_OPEN is false there is no Offramp payout to quote, so low/high
// are the gold content itself, the same as meltLow/meltHigh. When buying
// opens they become the share of that content set below. Either way these are
// estimates before fees, not offers.

import { BUYING_OPEN } from "@/lib/business";

import { getPriceSeed } from "@/lib/price-seed";

export const GRAMS_PER_OZ = 31.1035;
export const PAYOUT_LOW = BUYING_OPEN ? 0.8 : 1;
export const PAYOUT_HIGH = BUYING_OPEN ? 0.9 : 1;

export const KINDS = ["ring", "chain", "coin", "bracelet", "dental", "other"] as const;
export type Kind = (typeof KINDS)[number];

export const KARATS = ["10k", "14k", "18k", "22k", "24k", "not-sure"] as const;
export type Karat = (typeof KARATS)[number];

/** Fine-gold purity by karat stamp. */
export const PURITY: Record<Exclude<Karat, "not-sure">, number> = {
  "10k": 10 / 24,
  "14k": 14 / 24,
  "18k": 18 / 24,
  "22k": 22 / 24,
  "24k": 0.999,
};

/**
 * Typical weight ranges in grams, used when the seller marks weight
 * "not sure". Deliberately wide: a starting point, not a measurement.
 */
export const TYPICAL_GRAMS: Record<Kind, { low: number; high: number; hint: string }> = {
  ring: { low: 2, high: 8, hint: "a typical ring runs 2 to 8 g (wedding bands 3 to 6 g)" },
  chain: { low: 8, high: 30, hint: "a typical chain runs 8 to 30 g; heavy ones reach 50 g" },
  coin: { low: 8, high: 34, hint: "common gold coins run 8 to 34 g (a 1 oz coin is 31.1 g)" },
  bracelet: { low: 8, high: 25, hint: "a typical bracelet runs 8 to 25 g" },
  dental: { low: 2, high: 6, hint: "a single crown runs 2 to 6 g" },
  other: { low: 3, high: 15, hint: "small pieces usually run 3 to 15 g" },
};

export interface AskItemInput {
  kind: Kind;
  karat: Karat;
  /** grams; null/undefined = "not sure" → typical range for the kind */
  grams?: number | null;
}

/** Sites the panel runs on. "gvb" is the old short tag for goldvsbitcoin. */
export const BRANDS = ["offramp", "goldbuyer", "goldvsbitcoin"] as const;
export type Brand = (typeof BRANDS)[number];

export function normalizeBrand(v: unknown): Brand {
  const b = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (b === "gvb") return "goldvsbitcoin";
  return (BRANDS as readonly string[]).includes(b) ? (b as Brand) : "offramp";
}

export interface AskItemRange {
  low: number;
  high: number;
  /** value of the gold content itself, before any buyer's margin */
  meltLow: number;
  meltHigh: number;
  /** grams actually used for the math (typical band when not sure) */
  gramsLow: number;
  gramsHigh: number;
}

/**
 * Estimate for one piece at a given spot price.
 * "not-sure" karat prices the 10k–18k band (the common jewelry range).
 */
export function estimateItem(item: AskItemInput, spotUsdOz: number): AskItemRange {
  const perGramPure = spotUsdOz / GRAMS_PER_OZ;
  const purityLow = item.karat === "not-sure" ? PURITY["10k"] : PURITY[item.karat];
  const purityHigh = item.karat === "not-sure" ? PURITY["18k"] : PURITY[item.karat];

  const hasGrams = typeof item.grams === "number" && item.grams > 0;
  const gramsLow = hasGrams ? (item.grams as number) : TYPICAL_GRAMS[item.kind].low;
  const gramsHigh = hasGrams ? (item.grams as number) : TYPICAL_GRAMS[item.kind].high;

  return {
    low: perGramPure * purityLow * gramsLow * PAYOUT_LOW,
    high: perGramPure * purityHigh * gramsHigh * PAYOUT_HIGH,
    meltLow: perGramPure * purityLow * gramsLow,
    meltHigh: perGramPure * purityHigh * gramsHigh,
    gramsLow,
    gramsHigh,
  };
}

/** The site's gold price (src/lib/price-seed.ts), in the shape the panel and ledger use. */
export async function getSpot(): Promise<{ spot: number; asOf: string; source: string }> {
  const p = await getPriceSeed(60);
  return { spot: p?.goldPerOz ?? 0, asOf: p?.asOf ?? new Date().toISOString(), source: p ? "daily" : "none" };
}

export function isValidKind(v: unknown): v is Kind {
  return typeof v === "string" && (KINDS as readonly string[]).includes(v);
}

export function isValidKarat(v: unknown): v is Karat {
  return typeof v === "string" && (KARATS as readonly string[]).includes(v);
}
