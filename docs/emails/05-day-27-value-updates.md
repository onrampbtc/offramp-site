# 05 · Day 27 · Turn on value updates

- **Sent:** 27 days after the welcome. Skip if either update option is already on.
- **Single action:** turn on value updates in your ledger.
- **Merge fields:** `{{pct_since_saved}}` and `{{total_change}}` (both from the ledger, the same figures the ledger home shows as "since saved"), `{{ledger_url}}`, `{{unsubscribe_url}}`. If the person has no weighed piece, drop the first paragraph.
- **Status:** draft. Not wired to send.

## Brief (Ogilvy seven)

```
ONE READER:   Has pieces in the ledger and hasn't been back in weeks. Won't check a gold price daily.
PROMISE:      You can stop watching the gold price. You'll hear when it matters to your pieces.
NEWS / HOOK:  How far gold has moved since they saved their first piece, in their own dollars.
FACTS:        The switch reads "Email me when my gold's value moves 5% or more" (ledger home).
              It measures from the gold price on the day it's turned on, then from the last email
              (src/lib/ledger-updates.ts).
              A monthly summary is a second option (ledger home).
              Every email has a one-click unsubscribe (src/app/api/ledger/unsubscribe).
ASK:          Turn on value updates.
REPEAT:       New. The site's price alert ("email me when gold reaches $X") is the nearest relative.
```

## Subject lines

1. Stop checking the gold price
2. Want an email when your gold moves 5%?
3. One switch, and you can stop watching gold
4. Your gold moved {{pct_since_saved}} since you saved it
5. Let the ledger watch the price for you
6. A 5% move, in your inbox, in dollars
7. A note when your gold's value changes
8. Gold moves. Here's how to hear about it.
9. Turn on one switch in your ledger
10. Your gold, once a month, in one email

**Pick: 2.** It states the offer exactly, and a yes-or-no question is easy to answer.

## Preview text

One switch. We measure from today's gold price and write only when it's 5% higher or lower.

## Version A (Claude)

Since you saved your first piece, the gold price has moved {{pct_since_saved}}. For your pieces, that comes to {{total_change}}.

You don't have to keep checking. There's one switch in your ledger: "Email me when my gold's value moves 5% or more."

Turn it on and we measure from that day's gold price. When gold is 5% higher or lower, you get one email with the gold content of each piece. Then we measure from there.

If you'd rather hear on a schedule, there's a monthly summary too.

These emails report numbers. They don't predict where gold is going, and they don't tell you what to do with yours. Every one has a one-click unsubscribe.

Turn on value updates: {{ledger_url}}

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.
You're getting it because you saved a piece or signed up at offrampgold.com.
Unsubscribe with one click: {{unsubscribe_url}}
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

## Version B (Astra lane, wording pass)

Returned by `lane run astra` (GPT-6.3 Astra) on 2026-12-29. The packet held this draft and the rules, nothing else. Text is as returned.

#### Subject lines

1. Your gold’s value changed by {{total_change}}
2. Stop checking the gold price
3. Want an email when gold moves 5%?
4. Gold has moved {{pct_since_saved}} since you started
5. What gold’s {{pct_since_saved}} move means for your pieces
6. Let your ledger watch the gold price
7. Get your gold’s value by email
8. When gold moves 5%, you’ll know
9. Your gold’s value, once a month
10. No need to check gold every day

#### Pick

**1. Your gold’s value changed by {{total_change}}**

It puts the news in the reader’s own dollars and gives them a reason to open the email.

#### Preview text

You can stop checking the gold price. We'll email you when it rises or falls by 5% or more.

#### Body

Since you saved your first piece, the gold price has moved {{pct_since_saved}}. For your pieces, that's {{total_change}}.

You can stop checking. There's a switch in your ledger called "Email me when my gold's value moves 5% or more."

We measure from the gold price the day you turn it on, then from the price at our last email.

Each alert shows how much gold each piece contains, its gold content. The percentage of that gold's value a buyer offers is the share of melt.

There's a monthly summary too.

We don't predict prices or advise you to sell or hold. Every email has a one-click unsubscribe.

Turn on value updates: {{ledger_url}}

Offramp

This email is from Offramp, a gold buyer in Austin, Texas.  
You're getting it because you saved a piece or signed up at offrampgold.com.  
Unsubscribe with one click: {{unsubscribe_url}}  
Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701

#### Single action

Turn on value updates: {{ledger_url}}

## Recommended: Version A

A explains the switch in the order a reader needs: what it is, where it measures from, what arrives. B's pick puts a dollar change in the subject, which reads like the alert itself and is empty for anyone with no weighed piece; its fourth paragraph also says an alert shows "how much gold each piece contains", which is not what it shows.

## Checks (both versions)

- Hard rules: no kit, insurance, bitcoin payout or payout timing; no price prediction; no "we pay the most"; no offer called fair; no advice to sell or hold; no em dashes; Onramp not mentioned.
- Footer: says who it is from, carries 500 W 2nd St Ste 1900, Austin, TX 78701, and a one-click unsubscribe line.
- One action, one link.
- Ogilvy scorecard: promise stated as the reader's benefit; first line and line two checked against the subject; one reader; at least two checkable facts; opens on something concrete; 10 subject lines written before the pick.

