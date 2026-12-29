# 07 · Alert · Your gold moved 5%

- **Sent:** on the daily run when the gold price is 5% or more above or below the person's baseline: the price on the day they turned the switch on, then the price at their last alert. At most one a day.
- **Single action:** see each piece in your ledger.
- **Built in code:** `buildValueEmail({ kind: "move" })` in `src/lib/ledger-updates.ts`. The copy there matches the recommended version below.
- **Merge fields (all computed in code from `src/lib/ask.ts`):** `{{total}}`, `{{up_or_down}}`, `{{pct}}`, `{{then_day}}`, `{{then_total}}`, `{{change}}`, one line per piece, `{{not_counted}}`, `{{gold_price}}`, `{{price_day}}`, `{{then_gold_price}}`, `{{ledger_url}}`, `{{unsubscribe_url}}`.
- **Status:** dormant. Sends only with `RESEND_API_KEY`, `CRON_SECRET` and `LEDGER_UPDATES_SEND=1`.

## Brief (Ogilvy seven)

```
ONE READER:   Turned on "Email me when my gold's value moves 5% or more". Asked for exactly this.
PROMISE:      The moment your gold's value has moved, you know the new number.
NEWS / HOOK:  A dated move: gold is X% higher or lower than on the day we last wrote.
FACTS:        All computed: the percent move, the total now and then, the dollar change,
              each piece's gold content, the gold price used and when it was recorded.
ASK:          See each piece in your ledger.
REPEAT:       New. The site's one-time price alert is the nearest relative.
```

## Subject lines

1. Your gold: {{total}}, {{up_or_down}} {{pct}} since {{then_day}}
2. Your gold moved {{pct}}
3. Gold is {{up_or_down}} {{pct}}. Your pieces: {{total}}
4. {{change}} on your gold since {{then_day}}
5. A 5% move in your gold
6. Your gold's value moved {{pct}}
7. {{total}}: your gold after a {{pct}} move
8. The alert you asked for: gold moved {{pct}}
9. Your ledger changed by {{change}}
10. Gold moved. Here's your new number.

**Pick: 1.** Number, direction and date: the whole alert fits in the subject.

## Preview text

The gold content of your pieces moved {{change}}. Each piece is inside.

## Version A (Claude)

The gold price has moved {{pct}} since {{then_day}}. Here is what that did to the gold you track with Offramp.

Gold content today: {{total}}
On {{then_day}}: {{then_total}}
Change: {{change}} ({{pct}})

Your pieces
- {{name}} ({{karat}}, {{grams}}): {{content}}
- (one line per weighed piece)

{{not_counted}}

Gold price used: {{gold_price}} per troy ounce, recorded {{price_day}}. On {{then_day}} it was {{then_gold_price}}.

Gold content is the value of the gold in a piece at today's price: weight × purity × price. It is not an offer. A buyer pays a share of melt, because testing, refining and their margin come out of it.

See each piece in your ledger: {{ledger_url}}

This email is from Offramp, a gold buyer in Austin, Texas.
You are getting it because you turned on "Email me when my gold's value moves 5% or more" in your Gold Ledger.
Unsubscribe with one click: {{unsubscribe_url}}
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

## Version B (Astra lane, wording pass)

Returned by `lane run astra` (GPT-6.3 Astra) on 2026-12-29. The packet held this draft and the rules, nothing else. Text is as returned.

#### Subject lines

1. Your gold: {{total}}, {{up_or_down}} {{pct}} since {{then_day}}
2. Your gold is {{up_or_down}} {{pct}}
3. Your gold’s value changed by {{change}}
4. Your gold is now worth {{total}}
5. Your gold: {{up_or_down}} {{pct}} since {{then_day}}
6. Your gold’s value moved {{pct}}
7. Gold is {{up_or_down}} {{pct}}. Your pieces: {{total}}
8. Your gold alert: {{up_or_down}} {{pct}}
9. Your gold since {{then_day}}: {{change}}
10. What your gold is worth today

#### Pick

**1.** The reader gets the new value, direction, percentage and date without opening the email.

#### Preview text

Your gold’s value changed by {{change}}. See what each piece is worth.

#### Body

The gold in your pieces is worth {{total}} today.  
That’s {{up_or_down}} {{pct}} since {{then_day}}.

Gold content on {{then_day}}: {{then_total}}  
Change: {{change}} ({{pct}})

Your pieces

- {{name}} ({{karat}}, {{grams}}): {{content}}

{{not_counted}}

We used a gold price of {{gold_price}} per troy ounce, recorded {{price_day}}. On {{then_day}}, it was {{then_gold_price}}.

Gold content is the value of the gold in a piece at today’s price: weight × purity × price. It’s not an offer. A buyer pays a share of melt, or part of that value. The rest covers testing, refining and the buyer’s profit.

See each piece in your ledger: {{ledger_url}}

This email is from Offramp, a gold buyer in Austin, Texas.  
You’re getting it because you turned on “Email me when my gold’s value moves 5% or more” in your Gold Ledger.  
Unsubscribe with one click: {{unsubscribe_url}}  
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

#### Single action

See each piece in your ledger: {{ledger_url}}

## Recommended: Version B

B's first two lines are the whole alert: the value, the direction, the percent and the date. Same subject pick as A. The code in src/lib/ledger-updates.ts uses B.

## Checks (both versions)

- Hard rules: no kit, insurance, bitcoin payout or payout timing; no price prediction; no "we pay the most"; no offer called fair; no advice to sell or hold; no em dashes; Onramp not mentioned.
- Footer: says who it is from, carries 500 W 2nd St Ste 1900, Austin, TX 78701, and a one-click unsubscribe line.
- One action, one link.
- Ogilvy scorecard: promise stated as the reader's benefit; first line and line two checked against the subject; one reader; at least two checkable facts; opens on something concrete; 10 subject lines written before the pick.

