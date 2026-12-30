import { PLATED_MARK } from "./marks";

/*
  What a typed message is asking the panel to DO, worked out in code.

  The chat has two halves. This half handles anything with a number in it, or
  a request for a person: it reads karat, weight and offer out of the message
  and the panel does the sum with the same pricing route the form uses. The
  other half (/api/ask/chat) answers questions from the published guides. The
  model never sees a price to work out, so it can't get one wrong.

  When a message could be read two ways, this returns "unclear" and the panel
  asks. A wrong total is worse than one more question.
*/

export interface ChatPiece {
  karat: string | null;
  grams: number | null;
}

export type Intent =
  | { type: "estimate"; pieces: { karat: string; grams: number }[]; alsoAsk: boolean }
  | { type: "offer"; karat: string | null; grams: number | null; offer: number }
  | { type: "need-karat"; grams: number }
  | { type: "need-weight"; karat: string }
  | { type: "plated" }
  | { type: "ounces" }
  | { type: "other-karat" }
  | { type: "unclear" }
  | { type: "person" }
  | { type: "question" };

const FINENESS: Record<string, string> = { "417": "10k", "416": "10k", "583": "14k", "585": "14k", "750": "18k", "916": "22k", "917": "22k", "999": "24k" };
const DWT = 1.55517384;
const OZT = 31.1034768;

const num = (s: string) => parseFloat(s.replace(/,/g, ""));

function karatsIn(text: string): string[] {
  const out: string[] = [];
  // 14k, 14 kt, 14-karat, 14 carat, and the fineness numbers, in the order typed.
  // A fineness number directly before a weight unit ("750 grams") is a weight.
  const re = /(?<![\d.])(10|14|18|22|24)\s*-?\s*(?:kt?\b|karats?\b|carats?\b)|(?<![\d.$,])(417|416|583|585|750|916|917|999)(?![\d.,]*\d)(?!\s*(?:g\b|gr\b|grams?|dwt|penny|oz|ounce))/gi;
  for (const m of text.matchAll(re)) out.push(m[1] ? `${m[1]}k` : FINENESS[m[2]]);
  return out;
}

function gramsIn(text: string): number[] {
  const out: number[] = [];
  const re = /(\d[\d,]*(?:\.\d+)?|\.\d+)\s*-?\s*(g|gr|grams?|dwt|pennyweights?|ozt|troy\s*(?:oz|ounces?))\b/gi;
  for (const m of text.matchAll(re)) {
    const n = num(m[1]);
    const u = m[2].toLowerCase();
    const k = u.startsWith("g") ? 1 : u === "dwt" || u.startsWith("penny") ? DWT : OZT;
    if (n > 0) out.push(Math.round(n * k * 1000) / 1000);
  }
  return out;
}

const PERSON =
  /\b(talk|speak|chat|connect|get|reach|put me)\b[^.?!]{0,40}\b(person|human|someone|somebody|specialist|agent|rep|representative|owner)\b|^\s*(a\s+)?(real\s+|live\s+)?(human|person|agent|representative|operator)\b[\s.!?]*$|\b(call|text) (me|you)\b|\b(your|the) (phone )?number\b/i;
const OFFER_WORD = /\b(offer(ed|s|ing)?|quoted?|bid|wants? to (give|pay)|(will|would|gave|give|pay|paying|paid)\b)/i;
const MANY = /\b(each|apiece|both|pair|couple|two|three|four|five|six|several|a few|per piece)\b|\b\d+\s*x\b|\b([2-9]|1\d)\s+(?:(?:gold|10k|14k|18k|22k|24k)\s+)*(rings|chains|bracelets|coins|pieces|necklaces|bands|charms|earrings|crowns)\b/i;
const WANTS_VALUE = /\b(worth|value|valued|price|sell|how much|melt)\b/i;
// The person also asked something the sum doesn't answer.
const ALSO = /\b(pawn|shop|jewell?er|where|why|tax(es)?|legal|real|fake|test|should|when|clean|scale|percent|share)\b/i;

export function readIntent(text: string, prior: ChatPiece | null = null): Intent {
  const t = text.replace(/[\u2018\u2019]/g, "'").trim();
  const karats = karatsIn(t);
  const grams = gramsIn(t);
  const dollars = [...t.matchAll(/\$\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:dollars|bucks|usd)\b/gi)].map((m) => num(m[1] ?? m[2]));
  const odd = /(?<![\d.])(8|9|12|15|16|20|21|23)\s*-?\s*(?:kt?\b|karats?\b)/i.test(t);

  if (PERSON.test(t) && karats.length === 0 && dollars.length === 0) return { type: "person" };

  const aboutAPiece = grams.length > 0 || (karats.length > 0 && WANTS_VALUE.test(t) && /\b(my|i have|i've got|this|it'?s stamped|stamped)\b/i.test(t));
  if (PLATED_MARK.test(t) && aboutAPiece) return { type: "plated" };
  if (odd && karats.length === 0 && (grams.length > 0 || dollars.length > 0)) return { type: "other-karat" };

  // Kitchen ounces and troy ounces differ by 10 percent, so a bare "oz" isn't priced.
  const bareOunce = grams.length === 0 && /\d\s*-?\s*(oz|ounces?)\b/i.test(t) && !/troy/i.test(t);
  if (bareOunce && karats.length > 0) return { type: "ounces" };

  if (dollars.length === 1 && OFFER_WORD.test(t)) {
    if (karats.length > 1 || grams.length > 1 || MANY.test(t)) return { type: "unclear" };
    return { type: "offer", karat: karats[0] ?? prior?.karat ?? null, grams: grams[0] ?? prior?.grams ?? null, offer: dollars[0] };
  }

  if (grams.length > 0) {
    if (MANY.test(t) && !(karats.length > 1 && karats.length === grams.length && !/\b(each|apiece|both)\b/i.test(t))) return { type: "unclear" };
    if (karats.length === grams.length) {
      return { type: "estimate", pieces: karats.map((k, i) => ({ karat: k, grams: grams[i] })), alsoAsk: ALSO.test(t) };
    }
    if (karats.length === 0 && grams.length === 1) {
      if (prior?.karat) return { type: "estimate", pieces: [{ karat: prior.karat, grams: grams[0] }], alsoAsk: false };
      // "how many grams in ..." is a question, "it weighs 12 grams" is a piece
      return /\b(weighs?|have|got|is|about|around|it'?s|my|worth)\b/i.test(t) || t.length < 24 ? { type: "need-karat", grams: grams[0] } : { type: "question" };
    }
    return { type: "unclear" };
  }

  // A short follow-up: "what if it's 18k?", "and 10k?"
  if (karats.length === 1 && prior && t.length <= 48 && !/\b(mean|difference|better|real|why|how do|how can|versus|vs)\b/i.test(t)) {
    return prior.grams ? { type: "estimate", pieces: [{ karat: karats[0], grams: prior.grams }], alsoAsk: false } : { type: "need-weight", karat: karats[0] };
  }
  if (karats.length === 1 && aboutAPiece) return { type: "need-weight", karat: karats[0] };
  return { type: "question" };
}
