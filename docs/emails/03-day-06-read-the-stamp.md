# 03 · Day 6 · Read the stamp

- **Sent:** 6 days after the welcome. Most useful to anyone with a piece marked "Not sure".
- **Single action:** check the stamp and set the karat in your ledger.
- **Merge fields:** `{{ledger_url}}`, `{{unsubscribe_url}}`.
- **Status:** draft. Not wired to send.

## Brief (Ogilvy seven)

```
ONE READER:   Has a ring or chain and isn't sure what karat it is, or whether it's solid gold at all.
PROMISE:      Thirty seconds with the stamp tells you how much of the piece is gold, or that it's plated.
NEWS / HOOK:  The number 585 inside a ring.
FACTS:        417 = 10K (41.7% gold), 585 = 14K (58.3%), 750 = 18K (75.0%), 916 = 22K (91.7%),
              999 = 24K (99.9%) (src/lib/ask.ts PURITY; src/lib/ask/llm.ts stamp map).
              GP, GF, HGE and fractions like 1/20 mark plated or gold-filled pieces (PLATED_MARK).
              The ledger never values plated or gold-filled pieces (product rule).
              A stamp can be worn or wrong; an assay, a test of the metal, settles it.
ASK:          Check the stamp and set the karat in your ledger.
REPEAT:       Karat questions are about 19,500 searches a month in the seed question bank (STATE, 2026-07-11).
```

## Subject lines

1. What 585 inside a ring means
2. The numbers stamped on real gold
3. 14K or 14K GP? Two letters matter
4. Read the stamp before you trust a price
5. Is it solid gold? Check the stamp
6. 417, 585, 750: what your jewelry says
7. The stamp that means "plated"
8. How much of your ring is gold
9. Thirty seconds with your phone's camera
10. Where to find the karat on any piece

**Pick: 1.** A small mystery the reader can check on their own hand, in plain words.

## Preview text

585 means 14K, which is 58.3% gold. Two letters after the karat can mean it's plated.

## Version A (Claude)

Look inside the band of a gold ring and you'll usually find a tiny stamp. It tells you how much of the piece is gold.

- 10K or 417: 41.7% gold
- 14K or 585: 58.3% gold
- 18K or 750: 75.0% gold
- 22K or 916: 91.7% gold
- 24K or 999: 99.9% gold

On a chain, check the clasp and the small tab next to it. Your phone's camera on zoom works as a magnifier.

Then look for letters after the karat. GP, GF, HGE or a fraction like 1/20 mean plated or gold-filled: a thin layer of gold over another metal. Your ledger doesn't value those pieces, because weight and karat don't tell you how much gold is there.

No stamp at all? Leave the karat as "Not sure". A stamp can wear off, and it can also be wrong. An assay, which is a test of the metal itself, is what settles it.

Set the karat: {{ledger_url}}

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.
You're getting it because you saved a piece or signed up at offrampgold.com.
Unsubscribe with one click: {{unsubscribe_url}}
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

## Version B (Astra lane, wording pass)

Returned by `lane run astra` (GPT-6.3 Astra) on 2026-12-29. The packet held this draft and the rules, nothing else. Text is as returned.

#### Subject lines

1. What 585 inside your ring means
2. How much of your ring is gold?
3. Is your ring solid gold or plated?
4. What the stamp on your chain means
5. 14K or 14K GP? The difference matters
6. What 417, 585 and 750 mean
7. How to read a gold stamp
8. Where to find your chain’s karat
9. What GP after 14K means
10. Thirty seconds to check your gold

#### Pick

**1. What 585 inside your ring means**

It gives the reader a small mystery they can solve by looking at their own ring.

#### Preview text

585 means 14K, or 58.3% gold. Letters after the karat can tell you if your piece is plated.

#### Body

In thirty seconds, you can check how much of your ring is gold.  
A 585 stamp inside the band means 14K, or 58.3% gold.

- 10K or 417: 41.7% gold
- 14K or 585: 58.3% gold
- 18K or 750: 75.0% gold
- 22K or 916: 91.7% gold
- 24K or 999: 99.9% gold

These percentages show gold content. Share of melt is the percentage of that gold’s value a buyer offers.

On a chain, check the clasp and the tab beside it. Zoom in with your phone’s camera.

GP, GF, HGE or a fraction like 1/20 after the karat means plated or gold-filled. A thin layer of gold covers another metal. Your ledger never values these pieces because weight and karat can’t tell you how much gold they contain.

No stamp? Leave the karat as "Not sure". Stamps can wear off or be wrong. An assay, a test of the metal itself, settles it.

Set the karat: {{ledger_url}}

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.  
You're getting it because you saved a piece or signed up at offrampgold.com.  
Unsubscribe with one click: {{unsubscribe_url}}  
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

#### Single action

Check the stamp and set the karat in your ledger.

## Recommended: Version B

B answers the subject in its first two lines (585 means 14K, 58.3% gold). A makes the reader wait until the list. One cut before use: delete B's sentence beginning "These percentages show gold content. Share of melt is...". It is off the point of this email.

## Checks (both versions)

- Hard rules: no kit, insurance, bitcoin payout or payout timing; no price prediction; no "we pay the most"; no offer called fair; no advice to sell or hold; no em dashes; Onramp not mentioned.
- Footer: says who it is from, carries 500 W 2nd St Ste 1900, Austin, TX 78701, and a one-click unsubscribe line.
- One action, one link.
- Ogilvy scorecard: promise stated as the reader's benefit; first line and line two checked against the subject; one reader; at least two checkable facts; opens on something concrete; 10 subject lines written before the pick.

