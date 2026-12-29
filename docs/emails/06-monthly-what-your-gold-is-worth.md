# 06 · Monthly · What your gold is worth

- **Sent:** the first daily run of each calendar month (Austin time), to people who turned on the monthly summary. The month they opt in (or turn it back on) is skipped, so the first one covers a real month.
- **Single action:** see each piece in your ledger.
- **Built in code:** `buildValueEmail({ kind: "monthly" })` in `src/lib/ledger-updates.ts` produces the subject, text and HTML from real ledger data. The copy there matches the recommended version below.
- **Merge fields (all computed in code from `src/lib/ask.ts`):** `{{month}}`, `{{total}}`, `{{then_day}}`, `{{then_total}}`, `{{change}}`, `{{pct}}`, one line per piece (`{{name}}`, `{{karat}}`, `{{grams}}`, `{{content}}`), `{{not_counted}}`, `{{gold_price}}`, `{{price_day}}`, `{{then_gold_price}}`, `{{ledger_url}}`, `{{unsubscribe_url}}`.
- **Status:** dormant. Sends only with `RESEND_API_KEY`, `CRON_SECRET` and `LEDGER_UPDATES_SEND=1`.

## Brief (Ogilvy seven)

```
ONE READER:   Turned on the monthly summary. Wants the number in five seconds, from the subject line.
PROMISE:      Your gold's value this month, piece by piece, without opening anything.
NEWS / HOOK:  The number itself, and how it compares with a month ago.
FACTS:        All computed: total gold content, the same pieces at the gold price a month earlier,
              the change in dollars and percent, each piece's karat, grams and gold content,
              the gold price used and the day it was recorded.
ASK:          See each piece in your ledger.
REPEAT:       New. Opens and unsubscribes will say whether the number belongs in the subject.
```

## Subject lines

1. Your gold in {{month}}: {{total}}
2. {{total}}: your gold this month
3. Your gold is {{up_or_down}} {{pct}} this month
4. What your gold is worth: {{month}}
5. {{month}}: {{total}} in gold content
6. Your monthly gold number is in
7. Your pieces, priced for {{month}}
8. Gold content, {{month}}: {{total}} ({{change}})
9. This month's number for your gold
10. {{total}} today. {{then_total}} a month ago.

**Pick: 1.** The reader gets the answer without opening the email, which is the promise.

## Preview text

{{change}} ({{pct}}) since {{then_day}}. Each piece, by grams and karat, is inside.

## Version A (Claude)

Here is what the gold you track with Offramp is worth this month, piece by piece.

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
You are getting it because you turned on the monthly summary in your Gold Ledger.
Unsubscribe with one click: {{unsubscribe_url}}
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

*`{{not_counted}}` appears only when a piece lacks a weight or karat:* Not counted: 1 piece that needs a weight or karat. Add it in your ledger and it joins the total.

## Version B (Astra lane, wording pass)

Returned by `lane run astra` (GPT-6.3 Astra) on 2026-12-29. The packet held this draft and the rules, nothing else. Text is as returned.

#### Subject lines

1. Your gold is worth {{total}} ({{up_or_down}} {{pct}})
2. Your gold in {{month}} is worth {{total}}
3. {{total}} in gold this month
4. Your gold is {{up_or_down}} {{pct}} this month
5. What your gold is worth in {{month}}
6. Your gold was worth {{then_total}}. Now it’s {{total}}.
7. Your gold content for {{month}} is {{total}}
8. {{total}} today, {{then_total}} a month ago
9. How your gold’s value changed in {{month}}
10. Your gold this month, piece by piece

#### Pick

**1. Your gold is worth {{total}} ({{up_or_down}} {{pct}})**

The reader gets today’s value and the monthly change without opening the email.

#### Preview text

The same gold was worth {{then_total}} on {{then_day}}. That’s a change of {{change}}.

#### Body

The gold in your pieces is worth **{{total}}** today.  
On {{then_day}}, that same gold was worth {{then_total}}.  
That’s a change of {{change}} ({{pct}}).

**Your pieces**

- {{name}} ({{karat}}, {{grams}}): {{content}}
- (one line per weighed piece)

{{not_counted}}

We used the gold price recorded {{price_day}}, {{gold_price}} per troy ounce. On {{then_day}}, it was {{then_gold_price}}.

Gold content is the value of the gold in a piece. We multiply its weight by its purity and today’s gold price.

That value isn’t an offer. A buyer pays a share of melt, the amount left after testing, refining and the buyer’s margin.

See each piece in your ledger: {{ledger_url}}

This email is from Offramp, a gold buyer in Austin, Texas.  
You’re getting it because you turned on the monthly summary in your Gold Ledger.  
Unsubscribe with one click: {{unsubscribe_url}}  
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

*`{{not_counted}}` appears only when a piece lacks a weight or karat.*

One piece needs a weight or karat to count toward your total. If only the weight is missing, its value is shown per gram.

#### Single action

See each piece in your ledger: {{ledger_url}}

## Recommended: Version B

B's first line is the number. A opens on a setup line. B's subject also carries the change. The code in src/lib/ledger-updates.ts uses B.

## Checks (both versions)

- Hard rules: no kit, insurance, bitcoin payout or payout timing; no price prediction; no "we pay the most"; no offer called fair; no advice to sell or hold; no em dashes; Onramp not mentioned.
- Footer: says who it is from, carries 500 W 2nd St Ste 1900, Austin, TX 78701, and a one-click unsubscribe line.
- One action, one link.
- Ogilvy scorecard: promise stated as the reader's benefit; first line and line two checked against the subject; one reader; at least two checkable facts; opens on something concrete; 10 subject lines written before the pick.

