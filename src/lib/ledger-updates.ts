// Gold Ledger value updates: who is due an email, and what it says.
//
// Two emails, both opt-in from the ledger home:
//   move     "Email me when my gold's value moves 5% or more"
//   monthly  the monthly "what your gold is worth" summary
//
// DORMANT BY DEFAULT. Nothing is sent unless ALL of these are true:
//   1. RESEND_API_KEY is set (sendEmail in src/lib/notify.ts is a no-op without it)
//   2. LEDGER_UPDATES_SEND=1
//   3. CRON_SECRET is set, so only the scheduler can start a run
//   4. there is a key to sign unsubscribe links with
// Until then the daily step only counts who would be due. The one thing it
// may write while dormant is a missing 5% baseline (see runValueUpdates).
//
// Sending is "at most once": the person's row is re-read and checkpointed
// before each send, and the email goes only if that write landed. A crash or
// a failed send after the checkpoint means a missed email, never a second one.
//
// Every dollar figure comes from src/lib/ledger.ts, which calls estimateItem()
// in src/lib/ask.ts. The emails report numbers. They never forecast a price
// and never suggest selling or holding.

import { TRADE } from "@/lib/business";
import { createHmac, timingSafeEqual } from "node:crypto";
import { emailSpamReason } from "@/lib/intake";
import { isResendConfigured, ownerInbox, sendEmail } from "@/lib/notify";
import { authUserEmail } from "@/lib/supabase";
import {
  contentAt,
  getLedgerRowById,
  ledgerRowsWithUpdates,
  ledgerSpot,
  patchUpdates,
  piecesFor,
  spotHistory,
  spotOnOrBefore,
  totalOf,
  valuePiece,
  type LedgerRow,
  type LedgerUpdates,
  type PieceInput,
  type SpotDay,
  type ValuedPiece,
} from "@/lib/ledger";

const SITE = "https://offrampgold.com";
const ADDRESS = "500 W 2nd St Ste 1900, Austin, TX 78701";
export const MOVE_THRESHOLD = 0.05;
const TZ = "America/Chicago";

/** Emails sent per run, at most. The rest wait for the next run. */
export const SEND_CAP = 200;

function linkKey(): string {
  // || on purpose: an empty LEDGER_LINK_SECRET falls through to the service key.
  return (process.env.LEDGER_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
}

/**
 * True only when a run is allowed to send. Besides the email key and the
 * explicit switch, it needs CRON_SECRET (without it the scheduled route can
 * be started by anyone who copies the cron user agent) and a signing key
 * (without it every unsubscribe link in the email would be dead).
 */
export function updatesLive(): boolean {
  return (
    isResendConfigured() &&
    process.env.LEDGER_UPDATES_SEND === "1" &&
    Boolean(process.env.CRON_SECRET?.trim()) &&
    Boolean(linkKey())
  );
}

// ── unsubscribe link ──────────────────────────────────────────────────────

/**
 * Signs a ledger row id, so the unsubscribe link works without signing in.
 * Known limit, left as is: the signature does not change when a person
 * turns updates back on, so an old or forwarded link can turn them off
 * again. Turning off is all it can do. Rotating it needs a per-row counter.
 */
export function unsubToken(rowId: string): string {
  return createHmac("sha256", linkKey()).update(`ledger-unsubscribe:${rowId}`).digest("hex").slice(0, 40);
}

export function unsubTokenValid(rowId: string, token: unknown): boolean {
  if (typeof token !== "string" || !linkKey()) return false;
  const want = Buffer.from(unsubToken(rowId));
  const got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
}

export function unsubscribeUrl(rowId: string): string {
  return `${SITE}/api/ledger/unsubscribe?l=${rowId}&t=${unsubToken(rowId)}`;
}

// ── the email ─────────────────────────────────────────────────────────────

export type UpdateKind = "move" | "monthly";

export interface ValueEmailInput {
  kind: UpdateKind;
  /** the person's pieces as stored (names, karat, grams) */
  pieces: PieceInput[];
  spotNow: number;
  spotNowAt: string;
  /** the price being compared against: the last alert's price (move) or
   *  the price about a month ago (monthly) */
  spotThen: number;
  spotThenAt: string;
  unsubscribeUrl: string;
}

export interface ValueEmail {
  subject: string;
  preview: string;
  text: string;
  html: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const usd = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedUsd = (n: number) => (n < 0 ? "-" : "+") + usd(Math.abs(n));
const signedPct = (n: number) => (n < 0 ? "-" : "+") + Math.abs(n).toFixed(1) + "%";
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: TZ });
const grams = (g: number) => `${Number(g.toFixed(2))} g`;

function pieceLabel(p: ValuedPiece): string {
  return p.name || { ring: "Ring", chain: "Chain", coin: "Coin", bracelet: "Bracelet", dental: "Dental gold", other: "Piece" }[p.kind];
}

/**
 * Build a value-update email from real ledger data. Pure: no network, no
 * clock. Returns null when there is nothing to report (no weighed solid-gold
 * piece, or no usable price).
 */
export function buildValueEmail(input: ValueEmailInput): ValueEmail | null {
  const { kind, spotNow, spotThen } = input;
  if (!(spotNow > 0) || !(spotThen > 0)) return null;

  const valued = input.pieces.map((p) => valuePiece(p, spotNow));
  const totalNow = totalOf(valued);
  if (totalNow.content === null || totalNow.counted === 0) return null;

  const now = totalNow.content;
  const then = contentAt(input.pieces, spotThen);
  const change = Math.round((now - then) * 100) / 100;
  const pct = then > 0 ? ((now - then) / then) * 100 : 0;
  const up = change >= 0;
  const counted = valued.filter((p) => p.status === "valued");
  const waiting = totalNow.needWeight + totalNow.needKarat;
  const thenDay = day(input.spotThenAt);
  const nowDay = day(input.spotNowAt);
  const ledgerUrl = `${SITE}/ledger`;

  // Copy: docs/emails/06-monthly-what-your-gold-is-worth.md and
  // 07-alert-5-percent-move.md, the recommended version of each.
  const dir = up ? "up" : "down";
  const absPct = Math.abs(pct).toFixed(1) + "%";
  const subject =
    kind === "move"
      ? `Your gold: ${usd(now)}, ${dir} ${absPct} since ${thenDay}`
      : `Your gold is worth ${usd(now)} (${dir} ${absPct})`;
  const preview =
    kind === "move"
      ? `Your gold's value changed by ${signedUsd(change)}. See what each piece is worth.`
      : `The same gold was worth ${usd(then)} on ${thenDay}. That's a change of ${signedUsd(change)}.`;

  const lead = `The gold in your pieces is worth ${usd(now)} today.`;
  const compare =
    kind === "move"
      ? [`That's ${dir} ${absPct} since ${thenDay}.`, "", `Gold content on ${thenDay}: ${usd(then)}`, `Change: ${signedUsd(change)} (${signedPct(pct)})`]
      : [`On ${thenDay}, that same gold was worth ${usd(then)}.`, `That's a change of ${signedUsd(change)} (${signedPct(pct)}).`];
  const priceLine =
    kind === "move"
      ? `We used a gold price of ${usd(spotNow)} per troy ounce, recorded ${nowDay}. On ${thenDay}, it was ${usd(spotThen)}.`
      : `We used the gold price recorded ${nowDay}, ${usd(spotNow)} per troy ounce. On ${thenDay}, it was ${usd(spotThen)}.`;
  const explain =
    kind === "move"
      ? [
          "Gold content is the value of the gold in a piece at today's price: weight × purity × price. It's not an offer. A buyer pays a share of melt, or part of that value. The rest covers testing, refining and the buyer's profit.",
        ]
      : [
          "Gold content is the value of the gold in a piece. We multiply its weight by its purity and today's gold price.",
          "That value isn't an offer. A buyer pays a share of melt, the amount left after testing, refining and the buyer's margin.",
        ];
  const why =
    kind === "move"
      ? `You're getting it because you turned on "Email me when my gold's value moves 5% or more" in your Gold Ledger.`
      : `You're getting it because you turned on the monthly summary in your Gold Ledger.`;
  const from = `This email is from Offramp, a ${TRADE} in Austin, Texas.`;
  const waitingLine =
    waiting === 0
      ? ""
      : waiting === 1
        ? "One piece needs a weight or karat to count toward your total. If only the weight is missing, its value is shown per gram."
        : `${waiting} pieces need a weight or karat to count toward your total. A piece missing only its weight is shown per gram.`;

  const rows = counted.map((p) => ({
    label: pieceLabel(p),
    spec: `${p.karat.toUpperCase()}, ${grams(p.grams as number)}`,
    value: usd(p.content as number),
  }));

  const text = [
    lead,
    ...compare,
    "",
    "Your pieces",
    ...rows.map((r) => `- ${r.label} (${r.spec}): ${r.value}`),
    ...(waitingLine ? ["", waitingLine] : []),
    "",
    priceLine,
    "",
    explain.join("\n\n"),
    "",
    `See each piece in your ledger: ${ledgerUrl}`,
    "",
    from,
    why,
    `Unsubscribe with one click: ${input.unsubscribeUrl}`,
    `Offramp, ${ADDRESS}`,
  ].join("\n");

  const cell = "padding:9px 0;border-bottom:1px solid #D9CFBD;font-size:14px;";
  const small = "margin:10px 0 0;font-size:13px;line-height:1.5;color:#5A554C;";
  const html =
    `<!doctype html><html><body style="margin:0;padding:0;background:#F6F7F8;">` +
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}</div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F7F8;"><tr><td align="center" style="padding:24px 12px;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #D9CFBD;border-radius:2px;font-family:Inter,'Helvetica Neue',Arial,sans-serif;color:#5A554C;font-variant-numeric:tabular-nums;">` +
    `<tr><td style="padding:22px 22px 0;">` +
    `<p style="margin:0 0 14px;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#5A1F24;">Offramp · The Gold Ledger</p>` +
    `<p style="margin:0;font-size:15px;line-height:1.5;">The gold in your pieces is worth</p>` +
    `<p style="margin:2px 0 4px;font-size:34px;line-height:1.1;font-weight:600;letter-spacing:-.02em;color:#1D1B18;">${usd(now)} <span style="font-size:15px;font-weight:400;letter-spacing:0;color:#5A554C;">today</span></p>` +
    `<p style="margin:0 0 18px;font-size:14px;font-weight:600;color:${up ? "#067647" : "#B42318"};">${signedUsd(change)} (${signedPct(pct)}) <span style="font-weight:400;color:#5A554C;">since ${esc(thenDay)}, when it was ${usd(then)}</span></p>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1.5px solid #1D1B18;">` +
    rows
      .map(
        (r) =>
          `<tr><td style="${cell}color:#1D1B18;font-weight:600;">${esc(r.label)}<br><span style="font-weight:400;font-size:13px;color:#5A554C;">${esc(r.spec)}</span></td>` +
          `<td align="right" valign="top" style="${cell}color:#1D1B18;font-weight:600;white-space:nowrap;">${r.value}</td></tr>`
      )
      .join("") +
    `</table>` +
    (waitingLine ? `<p style="margin:14px 0 0;font-size:13.5px;line-height:1.5;">${esc(waitingLine)}</p>` : "") +
    `<p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#5A554C;">${esc(priceLine)}</p>` +
    explain.map((x) => `<p style="${small}">${esc(x)}</p>`).join("") +
    `<p style="margin:20px 0 22px;"><a href="${ledgerUrl}" style="display:inline-block;padding:12px 18px;border-radius:2px;background:#5A1F24;color:#FFFFFF;font-size:15px;font-weight:600;text-decoration:none;">See each piece in your ledger</a></p>` +
    `</td></tr>` +
    `<tr><td style="padding:16px 22px 20px;border-top:1px solid #D9CFBD;font-size:12px;line-height:1.6;color:#5A554C;">` +
    `${esc(from)}<br>` +
    `${esc(why)}<br>` +
    `<a href="${esc(input.unsubscribeUrl)}" style="color:#5A1F24;">Unsubscribe with one click</a><br>` +
    `Offramp, ${ADDRESS}` +
    `</td></tr></table></td></tr></table></body></html>`;

  return { subject, preview, text, html };
}

// ── who is due ────────────────────────────────────────────────────────────

export interface DueUpdate {
  row: LedgerRow;
  kind: UpdateKind;
  email: ValueEmail;
  spotNow: number;
}

export interface DueSummary {
  /** people with at least one option on */
  optedIn: number;
  due: DueUpdate[];
  /** the 5% switch is on but no baseline price was stored yet */
  needBaseline: LedgerRow[];
  skipped: Record<string, number>;
  spot: number | null;
  spotAsOf: string | null;
}

/** "2026-12" in Austin time: monthly summaries key off the calendar month. */
function monthKey(iso: string): string {
  const d = new Date(iso);
  const y = d.toLocaleDateString("en-US", { year: "numeric", timeZone: TZ });
  const m = d.toLocaleDateString("en-US", { month: "2-digit", timeZone: TZ });
  return `${y}-${m}`;
}

export interface DueContext {
  now: Date;
  spot: number;
  spotAsOf: string;
  /** the recorded gold price about 30 days ago, for the monthly comparison */
  monthAgo: SpotDay | null;
}

/**
 * Decide, for one person, whether an email is due and build it. Returns the
 * reason when nothing is due. Reads their pieces; changes nothing.
 *
 *   move     the option is on, and the gold price is 5% or more away from the
 *            person's baseline price (set when they turned the option on,
 *            then reset at each alert). Their pieces move by the same percent.
 *   monthly  the option is on, and no summary has gone out in the current
 *            calendar month (Austin time). The month a person opts in is
 *            skipped, so the first summary covers a real month.
 *
 * One email per person per run: when both are due, the monthly summary goes
 * (it carries the change) and the 5% baseline is reset with it. A person
 * alerted in the last 20 hours is not alerted again.
 */
export async function dueFor(row: LedgerRow, ctx: DueContext): Promise<DueUpdate | string> {
  const u = row.hints.updates;
  const { now, spot, spotAsOf, monthAgo } = ctx;
  if (u.unsubscribed_at) return "unsubscribed";

  // The later of "turned on" and "last sent": turning the option off and on
  // again starts the wait over, so it never triggers a summary the same month.
  const monthlyFrom = [u.monthly_since, u.last_monthly_at].filter((x): x is string => Boolean(x)).sort().pop();
  const monthlyDue =
    u.monthly && monthAgo !== null && monthKey(now.toISOString()) > monthKey(monthlyFrom ?? now.toISOString());
  const moved = u.move5 && u.baseline_spot ? Math.abs(spot / u.baseline_spot - 1) >= MOVE_THRESHOLD : false;
  const recentlyAlerted = u.last_alert_at ? now.getTime() - Date.parse(u.last_alert_at) < 20 * 3600 * 1000 : false;
  if (!monthlyDue && !(moved && !recentlyAlerted)) return "not-due";

  const pieces = await piecesFor(row.userId, row.hints.names);
  if (!pieces) return "read-failed";

  const kind: UpdateKind = monthlyDue ? "monthly" : "move";
  const email = buildValueEmail({
    kind,
    pieces,
    spotNow: spot,
    spotNowAt: spotAsOf,
    spotThen: monthlyDue ? (monthAgo as SpotDay).spot : (u.baseline_spot as number),
    spotThenAt: monthlyDue ? `${(monthAgo as SpotDay).d}T12:00:00Z` : (u.baseline_at ?? spotAsOf),
    unsubscribeUrl: unsubscribeUrl(row.id),
  });
  return email ? { row, kind, email, spotNow: spot } : "nothing-to-value";
}

/**
 * Select everyone who is due an email right now. Reads only. Left out before
 * the per-person check: reserved or disposable addresses (the same tagging
 * the site uses for spam). Nothing is due without a fresh stored gold price.
 * People come back in ledger row id order, one row per person.
 */
export async function selectDue(now: Date = new Date()): Promise<DueSummary> {
  const skipped: Record<string, number> = {};
  const skip = (why: string) => void (skipped[why] = (skipped[why] ?? 0) + 1);
  const none = (why: string, optedIn: number): DueSummary => ({
    optedIn,
    due: [],
    needBaseline: [],
    skipped: { [why]: Math.max(optedIn, 1) },
    spot: null,
    spotAsOf: null,
  });

  const rows = await ledgerRowsWithUpdates();
  if (!rows) return none("could-not-read-ledger-rows", 0);
  const { spot, asOf, stale } = await ledgerSpot();
  if (stale) return none("no-fresh-stored-gold-price", rows.length);

  const days = await spotHistory();
  const monthAgo = spotOnOrBefore(days, new Date(now.getTime() - 30 * 86400000).toISOString()) ?? days[0] ?? null;
  const ctx: DueContext = { now, spot, spotAsOf: asOf, monthAgo };
  const due: DueUpdate[] = [];
  const needBaseline: LedgerRow[] = [];

  for (const row of rows) {
    if (emailSpamReason(row.email)) { skip("reserved-or-disposable-address"); continue; }
    const u = row.hints.updates;
    if (u.move5 && !u.baseline_spot && !u.unsubscribed_at) needBaseline.push(row);
    const d = await dueFor(row, ctx);
    if (typeof d === "string") skip(d);
    else due.push(d);
  }
  return { optedIn: rows.length, due, needBaseline, skipped, spot, spotAsOf: asOf };
}

export interface RunResult {
  live: boolean;
  optedIn: number;
  due: { move: number; monthly: number };
  sent: { move: number; monthly: number };
  /** checkpointed, then the send failed: missed on purpose, not retried */
  failed: number;
  /** due, but over this run's cap of SEND_CAP: picked up by the next run */
  leftForNextRun: number;
  /** 5% baselines that were missing and are now set to today's price */
  baselinesSet: number;
  skipped: Record<string, number>;
  spot: number | null;
}

/** The option this email belongs to is still on, as the row stands right now. */
const stillWants = (u: LedgerUpdates, kind: UpdateKind) =>
  !u.unsubscribed_at && (kind === "monthly" ? u.monthly : u.move5);

/** Nothing has been sent or re-based since this person was selected. */
const untouchedSince = (now: LedgerUpdates, then: LedgerUpdates) =>
  now.last_alert_at === then.last_alert_at &&
  now.last_monthly_at === then.last_monthly_at &&
  now.baseline_spot === then.baseline_spot;

/**
 * The daily step. Selects who is due; sends only when updatesLive().
 *
 * For each person due, in row id order, up to SEND_CAP per run:
 *   1. read their row again. Skip if the option is now off, they
 *      unsubscribed, the address on the row changed, or another run got
 *      there first.
 *   2. check the address against the one they sign in with today. Skip if
 *      it differs (they changed email and have not opened the ledger since).
 *   3. write the checkpoint (last sent, new baseline) with the same checks
 *      applied to the row as it is at that moment.
 *   4. only if that write landed, send.
 * So two runs at once, a crash, or a failed write cannot produce a second
 * email. The cost is that a send failing after step 3 is a missed email.
 * The check in step 3 is read-then-write, not one statement: see mutateHints
 * in src/lib/ledger.ts for what would close that last gap.
 *
 * A missing 5% baseline (the switch was turned on while there was no fresh
 * price) is set to today's stored price on the first run that has one. That
 * is the only write this step makes while dormant.
 */
export async function runValueUpdates(now: Date = new Date()): Promise<RunResult> {
  const live = updatesLive();
  const sel = await selectDue(now);
  const result: RunResult = {
    live,
    optedIn: sel.optedIn,
    due: { move: 0, monthly: 0 },
    sent: { move: 0, monthly: 0 },
    failed: 0,
    leftForNextRun: 0,
    baselinesSet: 0,
    skipped: sel.skipped,
    spot: sel.spot,
  };
  const skip = (why: string) => void (result.skipped[why] = (result.skipped[why] ?? 0) + 1);
  const at = now.toISOString();

  if (sel.spot) {
    for (const row of sel.needBaseline) {
      const set = await patchUpdates(
        row.id,
        { baseline_spot: sel.spot, baseline_at: at },
        (u) => u.move5 && !u.baseline_spot && !u.unsubscribed_at
      );
      if (!set) continue;
      result.baselinesSet++;
      // keep the snapshot in step, so this is not mistaken for another run's work below
      row.hints.updates.baseline_spot = sel.spot;
      row.hints.updates.baseline_at = at;
    }
  }

  let attempts = 0;
  for (const d of sel.due) {
    result.due[d.kind]++;
    if (!live) continue;
    if (attempts >= SEND_CAP) { result.leftForNextRun++; continue; }
    attempts++;

    const fresh = await getLedgerRowById(d.row.id);
    if (
      !fresh ||
      !fresh.email ||
      fresh.email !== d.row.email ||
      !stillWants(fresh.hints.updates, d.kind) ||
      !untouchedSince(fresh.hints.updates, d.row.hints.updates)
    ) {
      skip("changed-since-selected");
      continue;
    }
    if ((await authUserEmail(fresh.userId)) !== fresh.email) { skip("sign-in-address-differs"); continue; }

    const marked = await patchUpdates(
      fresh.id,
      {
        // they are being told today's value, so the next 5% is measured from here
        baseline_spot: d.spotNow,
        baseline_at: at,
        ...(d.kind === "monthly" ? { last_monthly_at: at } : { last_alert_at: at }),
      },
      (u) => stillWants(u, d.kind) && untouchedSince(u, d.row.hints.updates)
    );
    if (!marked) { skip("checkpoint-not-written"); continue; }

    const link = unsubscribeUrl(fresh.id);
    const ok = await sendEmail({
      to: [fresh.email],
      subject: d.email.subject,
      text: d.email.text,
      html: d.email.html,
      replyTo: ownerInbox()[0],
      headers: { "List-Unsubscribe": `<${link}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    if (ok) result.sent[d.kind]++;
    else result.failed++;
  }
  return result;
}
