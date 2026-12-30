import { BUYING_OPEN } from "@/lib/business";

/*
  A last check on text we don't write by hand: saved answers and guide
  passages in the database can be older than the page they came from. While
  buying is off, anything that promises a kit, insurance, a payout share, a
  price lock, payment timing or payment in bitcoin is not shown to anyone.
  scripts/check-claims.mjs checks the pages themselves.
*/
const PROMISES: RegExp[] = [
  /\b(free|insured|prepaid|mail-in|shipping)\b[^.]{0,30}\bkit\b/i,
  /\bget-kit\b/i,
  /\$(25|100),?(000|k)\b[^.]{0,40}\b(insur|cover)/i,
  /\b(we|offramp)\b[^.]{0,40}\b(pay|pays|payout)\b[^.]{0,40}\d{2}\s*%/i,
  /\b\d{2}\s*(%|percent)?\s*(-|–|to)\s*\d{2}\s*(%|percent)\s+of\s+(the\s+)?(melt|spot)/i,
  /\block(s|ed)?\s+(in\s+)?(the|your|a|today'?s)?\s*(spot\s+)?(price|quote|offer)/i,
  /\b(48|24)[- ]hour/i,
  /\bsame[- ]day (wire|payment|payout)/i,
  /\b(paid|pay|payment|payout|sell(ing)? (your )?gold)\b[^.]{0,40}\bbitcoin\b/i,
];

export function breaksPromiseRule(text: string): boolean {
  return !BUYING_OPEN && PROMISES.some((p) => p.test(text));
}
