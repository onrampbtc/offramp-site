// Checks the chat's reading of typed messages. Run: node --experimental-strip-types scripts/check-intent.mjs
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "intent-"));
for (const f of ["marks", "intent"]) writeFileSync(join(dir, f + ".ts"), readFileSync(new URL(`../src/lib/ask/${f}.ts`, import.meta.url), "utf8").replace('"./marks"', '"./marks.ts"'));
const { readIntent } = await import(join(dir, "intent.ts"));
const P = { karat: "14k", grams: 22 };
const e = (karat, grams) => ({ type: "estimate", pieces: [{ karat, grams }] });
const cases = [
  ["14k chain 22 grams", null, e("14k", 22)], ["I have a 14 karat gold ring that weighs 4.1g", null, e("14k", 4.1)],
  ["stamped 585, 10 g", null, e("14k", 10)], ["750 grams of 18k", null, e("18k", 750)], ["18kt 12 dwt", null, e("18k", 18.662)],
  ["24k 1 troy ounce", null, e("24k", 31.103)], ["1,250 g 14k scrap", null, e("14k", 1250)],
  ["14k ring 5g and 18k chain 20g", null, { type: "estimate", pieces: [{ karat: "14k", grams: 5 }, { karat: "18k", grams: 20 }] }],
  ["what if it's 18k?", P, e("18k", 22)], ["and 10k", P, e("10k", 22)], ["it's 30 grams", P, e("14k", 30)],
  ["it weighs 12 grams", null, { type: "need-karat", grams: 12 }], ["what is my 14k ring worth", null, { type: "need-weight", karat: "14k" }],
  ["two 14k rings 5 grams each", null, { type: "unclear" }], ["3 14k rings, 12 g", null, { type: "unclear" }], ["a pair of 14k earrings 3 g", null, { type: "unclear" }],
  ["14k 5g and 7g", null, { type: "unclear" }], ["14k gp chain 20 grams", null, { type: "plated" }], ["1/20 14k gf 10 g worth?", null, { type: "plated" }],
  ["gold filled bracelet 14k 12 grams", null, { type: "plated" }], ["what does 14k gp mean", null, { type: "question" }],
  ["9k ring 4 grams", null, { type: "other-karat" }], ["21k bangle 20g", null, { type: "other-karat" }], ["14k chain 1 oz", null, { type: "ounces" }],
  ["pawn shop offered $900 for a 14k chain 22 grams", null, { type: "offer", karat: "14k", grams: 22, offer: 900 }],
  ["they offered me $1,100", P, { type: "offer", karat: "14k", grams: 22, offer: 1100 }], ["I was quoted 850 dollars", null, { type: "offer", karat: null, grams: null, offer: 850 }],
  ["offered $300 each for two 14k rings", null, { type: "unclear" }],
  ["can I talk to a person?", null, { type: "person" }], ["human", null, { type: "person" }], ["what is your phone number", null, { type: "person" }], ["get me a real person please", null, { type: "person" }],
  ["what does 585 mean on jewelry?", null, { type: "question" }], ["How do I find the karat stamp?", null, { type: "question" }], ["is 14k or 18k better", null, { type: "question" }],
  ["How much do pawn shops pay for gold?", null, { type: "question" }], ["what does 18k mean?", P, { type: "question" }], ["How is the gold price set?", null, { type: "question" }],
  ["how many grams are in an ounce", null, { type: "question" }], ["Can I sell gold without a receipt?", null, { type: "question" }], ["is a person taxed on gold", null, { type: "question" }],
];
let bad = 0;
for (const [text, prior, want] of cases) {
  const got = readIntent(text, prior);
  const { alsoAsk, ...rest } = got;
  if (JSON.stringify(rest) !== JSON.stringify(want)) { bad++; console.log("FAIL", JSON.stringify(text), "\n  want", JSON.stringify(want), "\n  got ", JSON.stringify(got)); }
}
if (!readIntent("how much would a pawn shop pay for 14k 10 grams").alsoAsk) { bad++; console.log("FAIL alsoAsk"); }
console.log(`${cases.length + 1 - bad} of ${cases.length + 1} passed`);
process.exit(bad ? 1 : 0);
