import { BUYING_OPEN, EMAIL_ADDRESS, HOURS, PHONE_DISPLAY } from "@/lib/business";

/*
  Questions about Offramp itself get a written answer, not a model's.

  The guides explain gold; they don't say whether we take mail or have a
  licence, so the model could only refuse or guess. These are the answers the
  owner stands behind. The ones about selling apply only while buying is off:
  when it opens, write new ones before turning this off.

  Each needs the question to be about us ("you", "your", "Offramp"), so
  "how does a buyer pay?" still goes to the guides.
  Tests: scripts/check-house.mjs
*/

export interface HouseAnswer {
  answer: string;
  sources: { title: string; url: string }[];
}

const SITE = "https://offrampgold.com";
const US = /\b(you|your|yours|offramp|this (site|company|business)|u|ya)\b/i;
const person = `You can call or text ${PHONE_DISPLAY}, ${HOURS}.`;

interface Rule {
  when: RegExp;
  not?: RegExp;
  closedOnly?: boolean;
  answer: string;
  link?: [string, string];
}

const RULES: Rule[] = [
  {
    when: /\b(review|reviews|testimonials?|ratings?|legit|legitimate|scam|trustworthy)\b/i,
    not: /\b(other|another|a|my|this) (buyer|shop|dealer|store)\b/i,
    answer: `Offramp has no customer reviews yet, and we won't show any until they're real. Before you sell to anyone, get two written offers and check each one against the gold content. ${person}`,
    link: ["About Offramp", "/about"],
  },
  {
    when: /\b(licen[cs]ed?|registered|registration|bonded|accredited|certified)\b/i,
    closedOnly: true,
    answer: `Offramp isn't buying gold yet. Before you sell to any buyer, ask to see their state registration, and ask us the same when we open. ${person}`,
    link: ["How to compare gold offers", "/learn/comparing-gold-offers"],
  },
  {
    when: /\b(bitcoin|btc|crypto\w*)\b/i,
    not: /\b(versus|vs|better|than)\b/i,
    answer: `No. Offramp doesn't pay in bitcoin.${BUYING_OPEN ? "" : " We aren't buying gold yet, so there's no payment of any kind to arrange."} ${person}`,
  },
  {
    when: /\b(mail|ship|shipping|send (you|in|my|it)|post|kit|label|insur\w+|package)\b/i,
    not: /\b(photo|picture|pic|email|e-mail|note|message|text)\b/i,
    closedOnly: true,
    answer: `Please don't mail us anything. Offramp isn't buying gold yet, so there's no kit and no shipping cover. You can join the waiting list and we'll write when that changes. In the meantime you can see what your gold is worth here.`,
    link: ["Waiting list", "/get-kit"],
  },
  {
    when: /\b(how (long|fast|soon|quick\w*)|when|same day)\b.*\b(pay|paid|payment|payout|money|cash|wire)\b|\b(pay|paid|payment|payout)\b.*\b(how (long|fast)|take)\b|\b(wire|zelle|venmo|paypal|check|cheque|cash)\b/i,
    not: /\bcheck (an|my|the|this|a) (offer|quote)\b/i,
    closedOnly: true,
    answer: `Offramp isn't buying gold yet, so there's no payment method or timing to promise. With any buyer, ask how and when you'd be paid, and get it in writing before you hand anything over.`,
    link: ["How to compare gold offers", "/learn/comparing-gold-offers"],
  },
  {
    when: /\b(what|how much|percent\w*|rate|%)\b.*\b(pay|paying|payout|offer|give)\b|\b(your|offramp'?s) (rate|payout|price|percent\w*)\b/i,
    closedOnly: true,
    answer: `Offramp isn't buying gold yet, so there's no rate to quote. The Estimate tab shows what the gold in your piece is worth before fees, and Check an offer shows what share of it another buyer is offering you.`,
    link: ["Gold calculator", "/gold-calculator"],
  },
  {
    when: /\b(do|are|will|can|would) (you|u|offramp)\b.*\b(buy|buying|purchase|take|accept)\b|\bsell\b.*\b(to|with) (you|u|offramp)\b/i,
    closedOnly: true,
    answer: `Not yet. Offramp isn't buying gold today. You can see what your piece is worth here, ask a person about it, or join the waiting list and we'll write when we open.`,
    link: ["Waiting list", "/get-kit"],
  },
  {
    when: /\b(where|address|located|location|office|visit|come (in|by)|walk[- ]?in|appointment|hours?|open|phone|number|call|email)\b/i,
    not: /\b(stamp|mark|karat|hallmark|safe|sell|buy)\b/i,
    answer: `The office is at 500 W 2nd St, Suite 1900, in downtown Austin, by appointment only. Call or text ${PHONE_DISPLAY}, ${HOURS}, or email ${EMAIL_ADDRESS}.`,
    link: ["Austin office", "/austin"],
  },
];

export function houseAnswer(question: string): HouseAnswer | null {
  if (!US.test(question)) return null;
  const rule = RULES.find((r) => !(r.closedOnly && BUYING_OPEN) && r.when.test(question) && !r.not?.test(question));
  if (!rule) return null;
  return { answer: rule.answer, sources: rule.link ? [{ title: rule.link[0], url: SITE + rule.link[1] }] : [] };
}
