# 04 · Day 13 · Share of melt

- **Sent:** 13 days after the welcome.
- **Single action:** see the share-of-melt line in your ledger.
- **Merge fields:** `{{ledger_url}}`, `{{unsubscribe_url}}`.
- **Status:** draft. Not wired to send.
- **Check before sending:** the 150-buyer figure. Source is the buyer-directory study recorded in `docs/STATE.md` (2026-07-11: "138/150 publish no rate"). Confirm the count still holds and that Offramp may cite it; if not, cut the first paragraph and open on the question.

## Brief (Ogilvy seven)

```
ONE READER:   Has an offer from a pawn shop, jeweler or mail-in buyer, or expects one, and can't tell
              whether it's low.
PROMISE:      One question shows how any offer compares with what your gold holds.
NEWS / HOOK:  Of 150 gold buyers' websites checked, 138 published no rate at all.
FACTS:        138 of 150 buyer websites publish no rate (docs/STATE.md, 2026-07-11, buyer-directory study).
              Melt = weight x purity x the day's gold price (src/lib/ask.ts).
              A buyer pays a share of melt: testing, refining and margin come out of it (panel copy).
              The ledger shows what 80% and 90% of melt come to, under the total (ledger home).
ASK:          See the share-of-melt line in your ledger.
REPEAT:       "Ask each buyer what share of melt they pay" is already live in the panel.
```

## Subject lines

1. The one question to ask any gold buyer
2. 138 of 150 gold buyers post no rate
3. "What share of melt do you pay?"
4. How to read an offer on your gold
5. An offer is a percentage. Find it.
6. Before you take an offer, do one division
7. What a buyer's offer is a share of
8. The number most gold buyers don't post
9. Melt, and the share of it you're offered
10. Turn any offer into a percentage

**Pick: 1.** It promises one useful thing and the body delivers it in the second paragraph.

## Preview text

138 of 150 buyer websites post no rate. Here's the question that gets you one.

## Version A (Claude)

A 2026 check of 150 gold buyers' websites found that 138 of them publish no rate at all.

So ask. One question works with any buyer, whether it's a pawn shop, a jeweler or a mail-in service: "What share of melt do you pay?"

Melt is the gold content of your piece: weight × purity × today's gold price. No buyer pays all of it, because testing, refining and their margin come out of it. What they pay is a share.

Your ledger already has the first number. Under your total, it shows what 80% and 90% of melt come to today. If you have an offer in hand, divide it by your gold content and you have its share.

We won't tell you whether a number is good. We'll show you what it's a share of.

See your share of melt: {{ledger_url}}

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.
You're getting it because you saved a piece or signed up at offrampgold.com.
Unsubscribe with one click: {{unsubscribe_url}}
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

## Version B (Astra lane, wording pass)

Returned by `lane run astra` (GPT-6.3 Astra) on 2026-12-29. The packet held this draft and the rules, nothing else. Text is as returned.

#### Subject lines

1. One question for any gold buyer
2. How to compare any gold offer
3. What share of melt do you pay?
4. 138 of 150 buyer websites listed no rate
5. What percentage of melt is your offer?
6. The number most gold buyers don’t list
7. How much of your gold’s value is offered?
8. What does your gold offer mean?
9. How to read a gold buyer’s offer
10. What 80% and 90% of melt look like

#### Pick

**1. One question for any gold buyer**

It promises something useful you can ask any buyer, and the second line delivers it.

#### Preview text

Of 150 gold buyers’ websites checked, 138 listed no rate. Here’s what to ask.

#### Body

One question helps you compare any offer with the value of the gold in your piece.

“What share of melt do you pay?”

It works with a pawn shop, a jeweler or a mail-in buyer. Of 150 gold buyers’ websites checked in 2026, 138 listed no rate.

Melt is the value of your piece’s gold content. It’s the piece’s weight × purity × today’s gold price. Buyers pay a share of melt because testing, refining and their profit come out of it.

Your ledger shows today’s melt value. Under the total, you’ll see what 80% and 90% of melt come to. If you have an offer, divide it by the total to see what share you’re being offered.

We’ll show you the numbers. You decide whether the offer is good.

See your share of melt: {{ledger_url}}

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.  
You’re getting it because you saved a piece or signed up at offrampgold.com.  
Unsubscribe with one click: {{unsubscribe_url}}  
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

#### Single action

See the share of melt line in your ledger.

## Recommended: Version B

B leads with the question the subject promises and moves the 150-buyer figure to support it. Its last line ("You decide whether the offer is good") hands the judgment to the reader without calling any offer fair. The 150-buyer figure still needs the check noted at the top of this file.

## Checks (both versions)

- Hard rules: no kit, insurance, bitcoin payout or payout timing; no price prediction; no "we pay the most"; no offer called fair; no advice to sell or hold; no em dashes; Onramp not mentioned.
- Footer: says who it is from, carries 500 W 2nd St Ste 1900, Austin, TX 78701, and a one-click unsubscribe line.
- One action, one link.
- Ogilvy scorecard: promise stated as the reader's benefit; first line and line two checked against the subject; one reader; at least two checkable facts; opens on something concrete; 10 subject lines written before the pick.

