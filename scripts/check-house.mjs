// Which questions get a written answer. Run: node --experimental-strip-types scripts/check-house.mjs
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// The "@/" alias doesn't exist outside Next: load copies side by side.
const dir = mkdtempSync(join(tmpdir(), "house-"));
writeFileSync(join(dir, "business.ts"), readFileSync("src/lib/business.ts"));
writeFileSync(join(dir, "house.ts"), readFileSync("src/lib/ask/house.ts", "utf8").replace("@/lib/business", "./business.ts"));
const { houseAnswer } = await import(join(dir, "house.ts"));
const CASES = [
  ["How much do you pay for gold?", "no rate"], ["what's your rate", "no rate"], ["What percent of melt do you pay?", "no rate"],
  ["Can I mail my gold to you?", "don't mail"], ["What is the insurance on your shipping kit?", "don't mail"], ["do you send a free kit", "don't mail"],
  ["Do you pay in bitcoin?", "doesn't pay in bitcoin"], ["Are you a licensed gold buyer?", "state registration"], ["Do you have reviews?", "no customer reviews"],
  ["is offramp legit?", "no customer reviews"], ["How long does it take you to pay?", "no payment method"], ["do you pay cash", "no payment method"],
  ["Do you buy silver coins?", "Not yet"], ["Can I sell my ring to you?", "Not yet"], ["Where are you located?", "500 W 2nd"], ["what are your hours", "500 W 2nd"],
  // the guides answer these
  ["What does 585 mean?", null], ["Should I sell my gold now or wait?", null], ["How do pawn shops pay for gold?", null], ["How do I sell inherited jewelry?", null],
  ["Is gold plated jewelry worth anything?", null], ["Where is the stamp on your ring usually?", null], ["Can you tell me what 14K GP means?", null],
  ["Do you think gold is better than bitcoin?", null], ["Is it safe to mail gold to a buyer?", null], ["Can I send you a photo?", null], ["What can you tell me about white gold?", null],
];
let bad = 0;
for (const [q, want] of CASES) {
  const got = houseAnswer(q)?.answer ?? null;
  if (want === null ? got !== null : !got?.includes(want)) { bad++; console.log(`FAIL ${q}\n  wanted ${want}\n  got ${got}`); }
}
console.log(`${CASES.length - bad} of ${CASES.length} passed`);
process.exit(bad ? 1 : 0);
