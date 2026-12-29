# 01 · Welcome

- **Sent:** right away, when someone saves a piece (panel, /ask or the ledger) or subscribes.
- **Single action:** open your ledger.
- **Merge fields:** `{{ledger_url}}`, `{{unsubscribe_url}}`. Subscribers with no saved piece get the alternate first line.
- **Status:** draft. Not wired to send.

## Brief (Ogilvy seven)

```
ONE READER:   Someone who just typed a ring's karat and weight into Offramp to see what an
              inherited or unworn piece holds. Not sure they want to sell. Wary of gold buyers.
PROMISE:      You can see what the gold in your piece is worth on any day, without asking
              anyone and without agreeing to anything.
NEWS / HOOK:  The piece they just saved now has a home, and a number that updates daily.
FACTS:        Each piece shows grams, karat, today's price per gram and gold content (ledger home).
              Gold content = weight x purity x the day's gold price; 14K is 58.3% gold (src/lib/ask.ts).
              The ledger keeps the gold price from the day a piece was saved (lead_items.spot_at_estimate).
              No weight means a per-gram value only; weights are never guessed (product rule).
              Sign-in is an email link, no password (Supabase Auth).
ASK:          Open your ledger.
REPEAT:       New message. The panel's "know what your gold holds" line is the nearest proven one.
```

## Subject lines

1. Your gold is saved. Here's how to check it.
2. The gold in your ring, priced every day
3. What your gold is worth, any day you look
4. Your ledger is open
5. You saved a piece. Here's what it's worth today.
6. Your gold, by the gram
7. Check your gold's value without asking anyone
8. Welcome to the Gold Ledger
9. Karat, grams, today's price: your gold in one place
10. The number on your gold, updated daily

**Pick: 7.** It is the promise in the reader's terms, and it names the thing they dread (asking a buyer).

## Preview text

Each piece by karat and grams, at today's gold price. No password, and no offer attached.

## Version A (Claude)

Hi,

You saved a piece with Offramp, so here's where it lives: your Gold Ledger.

Open it any day and each piece shows four things: its weight in grams, its karat, today's price per gram for that karat, and the gold content that comes to. It also keeps the gold price from the day you saved it, so you can see the change since.

Gold content is plain arithmetic: weight × purity × the day's gold price. A 14K piece is 58.3% gold. It isn't an offer, and looking costs nothing.

If a piece has no weight yet, the ledger shows a per-gram value and waits. We don't guess weights.

Open your ledger: {{ledger_url}}
Sign in with this email address. There's no password.

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.
You're getting it because you saved a piece or signed up at offrampgold.com.
Unsubscribe with one click: {{unsubscribe_url}}
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

*Alternate first line for a subscriber with no saved piece:* You signed up with Offramp, so here's the most useful thing we have: the Gold Ledger. Add a piece by karat and grams and it does the rest.

## Version B (Astra lane, wording pass)

Returned by `lane run astra` (GPT-6.3 Astra) on 2026-12-29. The packet held this draft and the rules, nothing else. Text is as returned.

#### Subject lines

1. Check your gold’s value without asking anyone
2. What’s the gold in your ring worth?
3. Your gold’s value, updated daily
4. See what your gold is worth today
5. Your piece is saved in your Gold Ledger
6. What your gold is worth per gram
7. Your gold’s value on any given day
8. See how your gold’s value has changed
9. Your ring at today’s gold price
10. Know what your gold holds

#### Pick

**1. Check your gold’s value without asking anyone**

It gives a wary reader a reason to look without having to talk to a buyer.

#### Preview text

Your saved piece is in your Gold Ledger. Its value updates daily. No password, no obligation.

#### Body

Hi,

Your Gold Ledger shows what the gold in your saved piece is worth today.

The value updates daily. Looking is free, and you don’t have to agree to anything.

Each entry shows weight in grams, karat, today’s price per gram for that karat and the value of the gold content. It also keeps the gold price from the day you saved the piece for comparison.

We value the gold content by multiplying weight by purity by today’s gold price. A 14K piece is 58.3% gold.

That value isn’t an offer. The percentage of it a buyer offers is called the share of melt.

Without a weight, you’ll see only the value per gram. We never guess weights.

Open your ledger: {{ledger_url}}  
Sign in with this email address. No password needed.

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.  
You’re getting it because you saved a piece or signed up at offrampgold.com.  
Unsubscribe with one click: {{unsubscribe_url}}  
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

*Alternate first line for a subscriber with no saved piece:* Your Gold Ledger shows what the gold in a piece is worth once you enter its karat and weight in grams.

#### Single action

Open your ledger: {{ledger_url}}

## Recommended: Version B

Astra's first line is the promise itself (what the gold in your saved piece is worth today), where A opens on a setup line. Use B's subject pick, which is also A's.

## Checks (both versions)

- Hard rules: no kit, insurance, bitcoin payout or payout timing; no price prediction; no "we pay the most"; no offer called fair; no advice to sell or hold; no em dashes; Onramp not mentioned.
- Footer: says who it is from, carries 500 W 2nd St Ste 1900, Austin, TX 78701, and a one-click unsubscribe line.
- One action, one link.
- Ogilvy scorecard: promise stated as the reader's benefit; first line and line two checked against the subject; one reader; at least two checkable facts; opens on something concrete; 10 subject lines written before the pick.

