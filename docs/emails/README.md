# Offramp email drafts: welcome series and value updates

Drafts only. Nothing here is wired to send, and nothing has been sent.
These come from Offramp the company. Each file holds the brief, 10 subject lines and a pick, preview text, two versions of the body (A: Claude, B: the Astra lane's wording pass) and which one is recommended.

| # | File | When | The one action | Recommended |
|---|---|---|---|---|
| 1 | `01-welcome.md` | Right away, on a saved piece or a signup | Open your ledger | B |
| 2 | `02-day-02-weigh-it.md` | Day 2 | Add the weight to your piece | A |
| 3 | `03-day-06-read-the-stamp.md` | Day 6 | Set the karat | B, one sentence cut |
| 4 | `04-day-13-share-of-melt.md` | Day 13 | See the share-of-melt line | B |
| 5 | `05-day-27-value-updates.md` | Day 27 | Turn on value updates | A |
| 6 | `06-monthly-what-your-gold-is-worth.md` | First daily run of each month, opt-in | See each piece | B (in code) |
| 7 | `07-alert-5-percent-move.md` | When gold is 5% from the person's baseline, opt-in | See each piece | B (in code) |

## Why these days

Day 2 and day 6 ask for the two facts the ledger needs (grams, karat) while the piece is still on the dresser. Day 13 is the first email about buyers, after the reader has a number of their own. Day 27 offers the switch just before a first monthly summary could go out. Five emails in 30 days, each with one job.

## Skip rules

- Email 2: skip when every piece already has a weight.
- Email 3: send to everyone; it matters most to pieces marked "Not sure".
- Email 5: skip when either update option is already on.
- Stop the series for anyone who unsubscribes. Emails 6 and 7 go only to people who turned them on in the ledger.

## What exists in code, and what doesn't

- Emails 6 and 7 are built by `buildValueEmail()` in `src/lib/ledger-updates.ts` from real ledger data, and the daily step `/api/ledger/updates` selects who is due. Sending stays off until `RESEND_API_KEY` and `CRON_SECRET` are set and `LEDGER_UPDATES_SEND=1`. It sends at most 200 emails a run and at most once per person: a send that fails is missed, not retried.
- Emails 1 to 5 are copy only. There is no scheduler, no per-person series state and no unsubscribe store for them yet. Build those before the series goes live; the unsubscribe link in emails 6 and 7 (`/api/ledger/unsubscribe`) covers value updates only.

## Rules every email follows

No promise of a mail-in kit, insurance, a bitcoin payout or payout timing. No price predictions. No "we pay the most", and no offer is called fair. No advice to sell or hold. Plain words, no em dashes. Every email says it is from Offramp, carries the address (500 W 2nd St Ste 1900, Austin, TX 78701) and a one-click unsubscribe line. Onramp is never mentioned.

Dollar figures are merge fields. They are filled by code from `src/lib/ask.ts`, never typed by hand and never written by a model.

## Before any of these is sent

1. Confirm the 150-buyer figure in email 4, or cut its sentence.
2. Read each recommended version aloud once.
3. Send a test to an Offramp inbox and check the unsubscribe link.
