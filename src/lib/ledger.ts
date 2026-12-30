// The Gold Ledger: valuation and data access for the signed-in home.
//
// Every dollar figure here is produced by estimateItem() in src/lib/ask.ts
// (melt = spot / 31.1035 x purity x grams). Nothing is computed by a model
// and no weight is ever guessed: a piece without a weight gets a per-gram
// value only, and a plated or gold-filled piece gets no value at all.
//
// WHAT IS STORED WHERE (no new tables or columns; migration-free)
//   lead_items             one row per piece: kind, karat ("10k".."24k",
//                          "not-sure" or "plated"), est_grams, photo_url,
//                          spot_at_estimate (gold price when saved), user_id.
//   leads (ledger row)     one row per signed-in person, tagged
//                          persona_hints.intake = "ledger", user_id = their
//                          auth id, email = their verified email. Its
//                          persona_hints holds:
//                            names      { <lead_items.id>: "Dad's ring" }
//                            dismissed  [ <leads.id> ]  records they chose to ignore
//                            updates    the value-update preference and its
//                                       state (see LedgerUpdates below)
//                          leads.consent_marketing mirrors "any update on".
//   Pieces added from the ledger home hang off the ledger row (lead_id).
//   Pieces saved from the panel or /ask keep their original lead and are
//   attached by stamping user_id (see claimLead).

import { estimateItem, getSpot, isValidKind, PURITY, type Kind } from "@/lib/ask";
import {
  deleteObject,
  deleteRows,
  insertRow,
  selectRows,
  signObjectUrl,
  updateRows,
  type AuthUser,
} from "@/lib/supabase";

export const SOLID_KARATS = ["10k", "14k", "18k", "22k", "24k"] as const;
export type SolidKarat = (typeof SOLID_KARATS)[number];
export type LedgerKarat = SolidKarat | "not-sure" | "plated";

/** Prices older than this are not shown as today's value (same rule as the panel). */
export const STALE_AFTER_MS = 72 * 3600 * 1000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

const cents = (n: number) => Math.round(n * 100) / 100;

export function isSolidKarat(v: unknown): v is SolidKarat {
  return typeof v === "string" && (SOLID_KARATS as readonly string[]).includes(v);
}

export function toLedgerKarat(v: unknown): LedgerKarat {
  if (isSolidKarat(v)) return v;
  return v === "plated" ? "plated" : "not-sure";
}

/**
 * A name that carries a plated or gold-filled mark: 14K GP, HGE, "gold
 * filled", "plated", vermeil, or a fraction with a karat as in "1/20 12K".
 * Narrower than PLATED_MARK in src/lib/ask/llm.ts, which reads stamps: names
 * are free text. "Nameplate" is a real piece, and a fraction on its own is a
 * coin size ("1/10 oz Gold Eagle"), so neither marks a piece as plated.
 */
const PLATED_NAME =
  /\b\d{1,2}\s*kt?\.?\s*(gp|gf|gep|ge|hge|rgp)\b|\b(gp|gf|gep|hge|rgp|kgp)\b|\bplated\b|gold[\s-]?filled|\bvermeil\b|\brolled gold\b|\b1\s*\/\s*(5|10|20|40)\s*\d{1,2}\s*kt?\b/i;

export function nameIsPlated(name: string | null | undefined): boolean {
  return Boolean(name && PLATED_NAME.test(name));
}

/** Clean a piece name typed by its owner. Empty string means "no name". */
export function cleanName(v: unknown): string {
  if (typeof v !== "string") return "";
  return v
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/** A weight in grams, or null. Never defaulted. */
export function cleanGrams(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  if (!isFinite(n) || n <= 0 || n >= 100000) return null;
  const rounded = Math.round(n * 100) / 100;
  return rounded > 0 ? rounded : null; // 0.001 g is not a weight
}

/** True when a weight was typed (as opposed to left blank). */
const gramsGiven = (v: unknown) => !(v === undefined || v === null || (typeof v === "string" && v.trim() === ""));

/** A ledger holds this many pieces; reads stop here, so adds and claims do too. */
export const MAX_PIECES = 200;
const FULL = `A ledger holds up to ${MAX_PIECES} pieces. Remove one to make room.`;

// ── valuation (pure) ──────────────────────────────────────────────────────

export interface PieceInput {
  id: string;
  name: string | null;
  kind: Kind;
  karat: LedgerKarat;
  grams: number | null;
  savedAt: string;
  spotAtSave: number | null;
  photoPath?: string | null;
}

export type PieceStatus = "valued" | "needs-weight" | "needs-karat" | "plated";

export interface ValuedPiece extends PieceInput {
  status: PieceStatus;
  /** share of the piece that is gold, e.g. 0.5833 for 14K */
  purity: number | null;
  /** today's price of one gram of this karat (gold content) */
  perGram: number | null;
  perGramAtSave: number | null;
  /** gold content today: grams x purity x today's price */
  content: number | null;
  contentAtSave: number | null;
  change: number | null;
  changePct: number | null;
  /** what 80% and 90% of melt come to: a buyer pays a share of melt */
  shareLow: number | null;
  shareHigh: number | null;
}

/** Today's price of one gram of a karat. Gold content only. */
export function perGram(karat: SolidKarat, spot: number): number {
  return estimateItem({ kind: "other", karat, grams: 1 }, spot).meltLow;
}

const EMPTY = {
  purity: null,
  perGram: null,
  perGramAtSave: null,
  content: null,
  contentAtSave: null,
  change: null,
  changePct: null,
  shareLow: null,
  shareHigh: null,
};

/** Value one piece at a gold price. spot <= 0 means "no usable price". */
export function valuePiece(p: PieceInput, spot: number): ValuedPiece {
  if (p.karat === "plated" || nameIsPlated(p.name)) return { ...p, ...EMPTY, status: "plated" };
  if (!isSolidKarat(p.karat)) return { ...p, ...EMPTY, status: "needs-karat" };

  const karat = p.karat;
  const purity = PURITY[karat];
  const hasSave = typeof p.spotAtSave === "number" && p.spotAtSave > 0;
  const pg = spot > 0 ? perGram(karat, spot) : null;
  const pgSave = hasSave ? perGram(karat, p.spotAtSave as number) : null;
  const pct = pg !== null && pgSave ? ((pg - pgSave) / pgSave) * 100 : null;

  if (!p.grams || p.grams <= 0) {
    return {
      ...p,
      ...EMPTY,
      status: "needs-weight",
      purity,
      perGram: pg === null ? null : cents(pg),
      perGramAtSave: pgSave === null ? null : cents(pgSave),
      changePct: pct === null ? null : Math.round(pct * 10) / 10,
    };
  }

  const item = { kind: p.kind, karat, grams: p.grams };
  const now = spot > 0 ? estimateItem(item, spot) : null;
  const then = hasSave ? estimateItem(item, p.spotAtSave as number) : null;
  const content = now ? cents(now.meltLow) : null;
  const contentAtSave = then ? cents(then.meltLow) : null;
  return {
    ...p,
    status: "valued",
    purity,
    perGram: pg === null ? null : cents(pg),
    perGramAtSave: pgSave === null ? null : cents(pgSave),
    content,
    contentAtSave,
    change: content !== null && contentAtSave !== null ? cents(content - contentAtSave) : null,
    changePct: pct === null ? null : Math.round(pct * 10) / 10,
    shareLow: now ? cents(now.meltLow * 0.8) : null,
    shareHigh: now ? cents(now.meltHigh * 0.9) : null,
  };
}

export interface LedgerTotal {
  /** gold content today, weighed solid-gold pieces only */
  content: number | null;
  counted: number;
  needWeight: number;
  needKarat: number;
  plated: number;
  /** change since saved, over pieces that have a saved price */
  change: number | null;
  changePct: number | null;
  shareLow: number | null;
  shareHigh: number | null;
}

export function totalOf(pieces: ValuedPiece[]): LedgerTotal {
  const valued = pieces.filter((p) => p.status === "valued" && p.content !== null);
  const withSave = valued.filter((p) => p.contentAtSave !== null);
  const sum = (xs: (number | null)[]) => cents(xs.reduce<number>((t, x) => t + (x ?? 0), 0));
  const then = sum(withSave.map((p) => p.contentAtSave));
  const nowSame = sum(withSave.map((p) => p.content));
  return {
    content: valued.length ? sum(valued.map((p) => p.content)) : null,
    counted: valued.length,
    needWeight: pieces.filter((p) => p.status === "needs-weight").length,
    needKarat: pieces.filter((p) => p.status === "needs-karat").length,
    plated: pieces.filter((p) => p.status === "plated").length,
    change: withSave.length ? cents(nowSame - then) : null,
    changePct: withSave.length && then > 0 ? Math.round(((nowSame - then) / then) * 1000) / 10 : null,
    shareLow: valued.length ? sum(valued.map((p) => p.shareLow)) : null,
    shareHigh: valued.length ? sum(valued.map((p) => p.shareHigh)) : null,
  };
}

/** Gold content of a set of pieces at one gold price (weighed solid gold only). */
export function contentAt(pieces: PieceInput[], spot: number): number {
  return totalOf(pieces.map((p) => valuePiece(p, spot))).content ?? 0;
}

export interface SpotDay {
  /** YYYY-MM-DD (UTC) */
  d: string;
  spot: number;
}

/** The pieces as they are now, valued at each day's recorded gold price. */
export function totalHistory(pieces: PieceInput[], days: SpotDay[]): { d: string; v: number }[] {
  const solid = pieces.filter((p) => valuePiece(p, 1).status === "valued");
  if (solid.length === 0) return [];
  return days.map((day) => ({ d: day.d, v: contentAt(solid, day.spot) }));
}

// ── gold price ────────────────────────────────────────────────────────────

export interface LedgerSpot {
  /** the stored gold price, or 0 when there is none to use */
  spot: number;
  asOf: string;
  /** true when no stored price is usable, or the newest one is over 72 hours old */
  stale: boolean;
}

/**
 * The gold price the ledger values with: the newest row of spot_prices, and
 * only that. getSpot() falls back to a live quote when the table can't be
 * read; a ledger total, an alert baseline and an email amount must not rest
 * on a number that was never recorded, so that fallback counts as "no price".
 */
export async function ledgerSpot(): Promise<LedgerSpot> {
  const { spot, asOf, source } = await getSpot();
  const at = Date.parse(asOf);
  const stored = source === "supabase" && isFinite(spot) && spot > 0 && isFinite(at);
  if (!stored) return { spot: 0, asOf, stale: true };
  return { spot, asOf, stale: Date.now() - at > STALE_AFTER_MS };
}

/** Daily gold price record (spot_prices), oldest first, one row per UTC day. */
export async function spotHistory(): Promise<SpotDay[]> {
  const res = await selectRows("spot_prices", "select=ts,gold_usd_oz&order=ts.desc&limit=1000");
  const byDay = new Map<string, number>();
  for (const row of res.data ?? []) {
    const d = String(row.ts).slice(0, 10);
    const spot = Number(row.gold_usd_oz);
    // rows arrive newest first: the first one seen for a day is that day's last
    if (spot > 0 && !byDay.has(d)) byDay.set(d, spot);
  }
  return [...byDay.entries()].map(([d, spot]) => ({ d, spot })).sort((a, b) => a.d.localeCompare(b.d));
}

/** The recorded price on or before a date, or null. */
export function spotOnOrBefore(days: SpotDay[], isoDate: string): SpotDay | null {
  const d = isoDate.slice(0, 10);
  let hit: SpotDay | null = null;
  for (const day of days) {
    if (day.d <= d) hit = day;
    else break;
  }
  return hit;
}

// ── the ledger row (names, ignored records, update preference) ────────────

export interface LedgerUpdates {
  /** "Email me when my gold's value moves 5% or more" */
  move5: boolean;
  /** monthly "what your gold is worth" summary */
  monthly: boolean;
  changed_at: string | null;
  /** gold price the next 5% move is measured from (set when the switch is
   *  turned on, and again each time an alert is sent) */
  baseline_spot: number | null;
  baseline_at: string | null;
  /** when the monthly option was turned on: the first summary goes out the
   *  following calendar month */
  monthly_since: string | null;
  last_alert_at: string | null;
  last_monthly_at: string | null;
  /** set by the unsubscribe link; both options are turned off with it */
  unsubscribed_at: string | null;
}

export const NO_UPDATES: LedgerUpdates = {
  move5: false,
  monthly: false,
  changed_at: null,
  baseline_spot: null,
  baseline_at: null,
  monthly_since: null,
  last_alert_at: null,
  last_monthly_at: null,
  unsubscribed_at: null,
};

export interface LedgerHints {
  intake: "ledger";
  /** keeps the row out of the owner inbox's "active" list */
  status: "closed";
  created_at: string;
  names: Record<string, string>;
  dismissed: string[];
  updates: LedgerUpdates;
}

export interface LedgerRow {
  id: string;
  email: string;
  userId: string;
  hints: LedgerHints;
}

function readHints(raw: unknown): LedgerHints {
  const h = (raw && typeof raw === "object" ? raw : {}) as Partial<LedgerHints>;
  const names: Record<string, string> = {};
  if (h.names && typeof h.names === "object") {
    for (const [k, v] of Object.entries(h.names)) if (isUuid(k) && typeof v === "string" && v) names[k] = v;
  }
  return {
    intake: "ledger",
    status: "closed",
    created_at: typeof h.created_at === "string" ? h.created_at : new Date().toISOString(),
    names,
    dismissed: Array.isArray(h.dismissed) ? h.dismissed.filter(isUuid) : [],
    updates: { ...NO_UPDATES, ...(h.updates && typeof h.updates === "object" ? h.updates : {}) },
  };
}

function toRow(raw: Record<string, unknown>): LedgerRow {
  return {
    id: String(raw.id),
    email: String(raw.email),
    userId: String(raw.user_id),
    hints: readHints(raw.persona_hints),
  };
}

const LEDGER_ROW = "persona_hints->>intake=eq.ledger&select=id,email,user_id,persona_hints";

/**
 * One person, one ledger row. Nothing in the database enforces that until
 * supabase/migrations/0007_ledger_unique.sql is run, so every read picks the
 * same row (lowest id) and a failed read is never taken for "no row".
 */
export type RowLookup = { ok: true; row: LedgerRow | null } | { ok: false };

export async function findLedgerRow(userId: string): Promise<RowLookup> {
  const res = await selectRows("leads", `user_id=eq.${userId}&${LEDGER_ROW}&order=id.asc&limit=1`);
  if (!res.ok || !res.data) return { ok: false };
  return { ok: true, row: res.data[0] ? toRow(res.data[0]) : null };
}

export async function getLedgerRowById(id: string): Promise<LedgerRow | null> {
  if (!isUuid(id)) return null;
  const res = await selectRows("leads", `id=eq.${id}&${LEDGER_ROW}&limit=1`);
  return res.ok && res.data?.[0] ? toRow(res.data[0]) : null;
}

/** Every ledger row a person has (more than one only if a duplicate slipped in). */
export async function ledgerRowsOf(userId: string): Promise<LedgerRow[]> {
  const res = await selectRows("leads", `user_id=eq.${userId}&${LEDGER_ROW}&order=id.asc&limit=20`);
  return (res.data ?? []).map(toRow);
}

/**
 * Ledger rows with an update option on: the daily step's starting list. One
 * row per person, in id order, read a page at a time so nobody past the
 * first thousand is left out. Null when a read fails.
 */
export async function ledgerRowsWithUpdates(): Promise<LedgerRow[] | null> {
  const PAGE = 1000;
  const seen = new Set<string>();
  const out: LedgerRow[] = [];
  for (let page = 0; page < 50; page++) {
    const res = await selectRows(
      "leads",
      `${LEDGER_ROW}&user_id=not.is.null&or=(persona_hints->updates->>move5.eq.true,persona_hints->updates->>monthly.eq.true)&order=id.asc&limit=${PAGE}&offset=${page * PAGE}`
    );
    if (!res.ok || !res.data) return null;
    for (const raw of res.data) {
      const row = toRow(raw);
      if (seen.has(row.userId)) continue;
      seen.add(row.userId);
      out.push(row);
    }
    if (res.data.length < PAGE) break;
  }
  return out;
}

/**
 * Change part of a ledger row's stored JSON. The row is read immediately
 * before the write and only the given change is applied to that fresh copy,
 * so a snapshot taken earlier (by the daily step, or by a slow request) can
 * no longer put back a subscription the person has turned off or drop a
 * rename made in between. Return false from `change` to leave the row alone.
 *
 * This narrows the window to the gap between this read and this write. It
 * does not close it: that takes one statement in the database (a function
 * that sets single JSON fields), which is the follow-up to migration 0007.
 */
async function mutateHints(
  rowId: string,
  change: (h: LedgerHints) => boolean | void,
  extra?: (h: LedgerHints) => Record<string, unknown>
): Promise<LedgerRow | null> {
  const fresh = await getLedgerRowById(rowId);
  if (!fresh) return null;
  if (change(fresh.hints) === false) return null;
  const res = await updateRows("leads", `id=eq.${fresh.id}&user_id=eq.${fresh.userId}`, {
    persona_hints: fresh.hints,
    ...(extra ? extra(fresh.hints) : {}),
  });
  return res.ok && res.data && res.data.length > 0 ? fresh : null;
}

const consent = (h: LedgerHints) => ({ consent_marketing: h.updates.move5 || h.updates.monthly });

/**
 * The person's ledger row, created on first use.
 *
 * Also keeps the row's address in step with the one the person signs in
 * with. If they changed their email, the new one is stored and both update
 * options are turned off: emails that name their pieces and values must not
 * keep going to the old mailbox, and the new one has not asked for them.
 */
export async function ensureLedgerRow(user: AuthUser): Promise<{ row: LedgerRow; created: boolean } | null> {
  const found = await findLedgerRow(user.id);
  if (!found.ok) return null; // a failed read is not "no row": never insert on it

  if (found.row) {
    if (found.row.email === user.email) return { row: found.row, created: false };
    const moved = await mutateHints(
      found.row.id,
      (h) => {
        h.updates.move5 = false;
        h.updates.monthly = false;
        h.updates.changed_at = new Date().toISOString();
      },
      () => ({ email: user.email, consent_marketing: false })
    );
    if (!moved) return null;
    return { row: { ...moved, email: user.email }, created: false };
  }

  const hints = readHints({ created_at: new Date().toISOString() });
  const ins = await insertRow("leads", {
    email: user.email,
    user_id: user.id,
    consent_marketing: false,
    source_property: "offramp",
    persona_hints: hints,
  });
  if (!ins.ok || !ins.data?.[0]) return null;
  const mine = toRow(ins.data[0]);

  // Two first visits at once can both get here. Both then read again, agree
  // on the lowest id, and the other one removes the row it just made.
  const again = await findLedgerRow(user.id);
  if (again.ok && again.row && again.row.id !== mine.id) {
    await deleteRows("leads", `id=eq.${mine.id}&user_id=eq.${user.id}`);
    return { row: again.row, created: false };
  }
  return { row: mine, created: true };
}

// ── pieces ────────────────────────────────────────────────────────────────

const ITEM_COLS = "id,lead_id,kind,karat,est_grams,photo_url,spot_at_estimate,created_at";

function toPiece(raw: Record<string, unknown>, names: Record<string, string>): PieceInput {
  const id = String(raw.id);
  const grams = raw.est_grams === null || raw.est_grams === undefined ? null : cleanGrams(Number(raw.est_grams));
  const spotAtSave = raw.spot_at_estimate ? Number(raw.spot_at_estimate) : null;
  return {
    id,
    name: names[id] ?? null,
    kind: isValidKind(raw.kind) ? raw.kind : "other",
    karat: toLedgerKarat(raw.karat),
    grams,
    savedAt: String(raw.created_at),
    spotAtSave: spotAtSave && spotAtSave > 0 ? spotAtSave : null,
    photoPath: typeof raw.photo_url === "string" && raw.photo_url ? raw.photo_url : null,
  };
}

/** A signed-in person's pieces, newest first. */
export async function piecesFor(userId: string, names: Record<string, string>): Promise<PieceInput[] | null> {
  const res = await selectRows(
    "lead_items",
    `user_id=eq.${userId}&select=${ITEM_COLS}&order=created_at.desc&limit=${MAX_PIECES}`
  );
  if (!res.ok || !res.data) return null;
  return res.data.map((r) => toPiece(r, names));
}

/** How many pieces a person holds, or null when the count can't be read. */
async function pieceCount(userId: string): Promise<number | null> {
  const res = await selectRows("lead_items", `user_id=eq.${userId}&select=id&limit=${MAX_PIECES + 1}`);
  return res.ok && res.data ? res.data.length : null;
}

async function ownPiece(userId: string, id: string): Promise<Record<string, unknown> | null> {
  if (!isUuid(id)) return null;
  const res = await selectRows("lead_items", `id=eq.${id}&user_id=eq.${userId}&select=${ITEM_COLS}&limit=1`);
  return res.ok && res.data?.[0] ? res.data[0] : null;
}

export interface PieceFields {
  name?: unknown;
  karat?: unknown;
  grams?: unknown;
}

const BAD_WEIGHT = "Enter the weight in grams, for example 6.2.";

/** Add a piece by karat and (optionally) grams. */
export async function addPiece(user: AuthUser, fields: PieceFields): Promise<{ id: string } | { error: string }> {
  const karat = toLedgerKarat(fields.karat);
  if (fields.karat !== "not-sure" && karat === "not-sure") return { error: "Pick a karat." };
  const grams = cleanGrams(fields.grams);
  if (gramsGiven(fields.grams) && grams === null) return { error: BAD_WEIGHT };
  const name = cleanName(fields.name);

  const ensured = await ensureLedgerRow(user);
  if (!ensured) return { error: "Could not open your ledger." };
  const { row } = ensured;

  const held = await pieceCount(user.id);
  if (held === null) return { error: "Could not save that piece." };
  if (held >= MAX_PIECES) return { error: FULL };

  const { spot, stale } = await ledgerSpot();
  const priced = !stale && isSolidKarat(karat) && grams !== null && !nameIsPlated(name);
  const r = priced ? estimateItem({ kind: "other", karat, grams }, spot) : null;
  const ins = await insertRow("lead_items", {
    lead_id: row.id,
    user_id: user.id,
    kind: "other",
    karat,
    est_grams: grams,
    provisional_low: r ? cents(r.low) : null,
    provisional_high: r ? cents(r.high) : null,
    spot_at_estimate: stale ? null : spot,
  });
  if (!ins.ok || !ins.data?.[0]) return { error: "Could not save that piece." };
  const id = String(ins.data[0].id);
  if (name) await mutateHints(row.id, (h) => void (h.names[id] = name));
  return { id };
}

/** Rename a piece, or set its karat or weight. Only the owner's own pieces. */
export async function updatePiece(
  user: AuthUser,
  id: string,
  fields: PieceFields
): Promise<{ ok: true } | { error: string }> {
  const own = await ownPiece(user.id, id);
  if (!own) return { error: "That piece isn't in your ledger." };

  const patch: Record<string, unknown> = {};
  if (fields.karat !== undefined) {
    const karat = toLedgerKarat(fields.karat);
    if (fields.karat !== "not-sure" && karat === "not-sure") return { error: "Pick a karat." };
    patch.karat = karat;
  }
  if (fields.grams !== undefined) {
    const grams = cleanGrams(fields.grams);
    if (gramsGiven(fields.grams) && grams === null) return { error: BAD_WEIGHT };
    patch.est_grams = grams;
  }
  if (Object.keys(patch).length > 0) {
    const upd = await updateRows("lead_items", `id=eq.${id}&user_id=eq.${user.id}`, patch);
    if (!upd.ok) return { error: "Could not save that change." };
  }

  if (fields.name !== undefined) {
    const ensured = await ensureLedgerRow(user);
    const name = cleanName(fields.name);
    const saved =
      ensured &&
      (await mutateHints(ensured.row.id, (h) => {
        if (name) h.names[id] = name;
        else delete h.names[id];
      }));
    if (!saved) return { error: "Could not save the name." };
  }
  return { ok: true };
}

/**
 * Remove a piece, its name and its stored photo. The photo goes first: if it
 * can't be deleted the piece stays, so a private photo is never left behind
 * with nothing pointing at it.
 */
export async function removePiece(user: AuthUser, id: string): Promise<{ ok: true } | { error: string }> {
  const own = await ownPiece(user.id, id);
  if (!own) return { error: "That piece isn't in your ledger." };
  if (typeof own.photo_url === "string" && own.photo_url) {
    if (!(await deleteObject("ask-photos", own.photo_url))) {
      return { error: "Could not remove that piece's photo, so the piece was kept. Try again." };
    }
  }
  const del = await deleteRows("lead_items", `id=eq.${id}&user_id=eq.${user.id}`);
  if (!del.ok) return { error: "Could not remove that piece." };
  const found = await findLedgerRow(user.id);
  if (found.ok && found.row && found.row.hints.names[id]) {
    await mutateHints(found.row.id, (h) => void delete h.names[id]);
  }
  return { ok: true };
}

// ── claiming saved records ────────────────────────────────────────────────
//
// A record is attached only when (a) it was saved under the email this
// person has just proven they own, and (b) they point at it. Pointing at it
// means picking it from the "also found under this email" list, or arriving
// from the save itself: the ledger page sends a session id only when this
// same browser made that save (see LedgerClient). A session id in a link
// someone else sent proves nothing about who saved the record, so it is
// never claimed on sight; it waits in the list for an explicit Add.

export type ClaimResult =
  | { ok: true; leadId: string; items: number }
  | { ok: false; why: "not-found" | "full" | "failed" };

export const CLAIM_ERRORS: Record<"full" | "failed", string> = {
  full: `A ledger holds up to ${MAX_PIECES} pieces, and adding this record would pass that. Remove a piece first.`,
  failed: "That record didn't attach, and nothing was changed. Try again.",
};

/**
 * Attach one unclaimed record saved under the verified email.
 *
 * Order matters. The record is checked first, its pieces are stamped next,
 * and the record itself is stamped last. If stamping the pieces fails,
 * nothing has been claimed and the record is still in the "also found" list
 * to try again. (Stamping the record first could leave it marked as claimed
 * with its pieces stranded.) One statement in the database would make the
 * two writes a single step; until then this order is the safe one.
 */
export async function claimLead(user: AuthUser, leadId: string): Promise<ClaimResult> {
  if (!isUuid(leadId)) return { ok: false, why: "not-found" };
  const mine = `id=eq.${leadId}&email=eq.${encodeURIComponent(user.email)}&user_id=is.null`;

  const lead = await selectRows("leads", `${mine}&select=id&limit=1`);
  if (!lead.ok || !lead.data) return { ok: false, why: "failed" };
  if (lead.data.length === 0) return { ok: false, why: "not-found" };

  const waiting = await selectRows("lead_items", `lead_id=eq.${leadId}&user_id=is.null&select=id&limit=${MAX_PIECES + 1}`);
  const held = await pieceCount(user.id);
  if (!waiting.ok || !waiting.data || held === null) return { ok: false, why: "failed" };
  if (waiting.data.length === 0) return { ok: false, why: "not-found" }; // a note or a signup: no pieces to attach
  if (held + waiting.data.length > MAX_PIECES) return { ok: false, why: "full" };

  const items = await updateRows("lead_items", `lead_id=eq.${leadId}&user_id=is.null`, { user_id: user.id });
  if (!items.ok || !items.data) return { ok: false, why: "failed" };

  const stamped = await updateRows("leads", mine, { user_id: user.id });
  if (!stamped.ok) {
    // The pieces are in the ledger, which is what the person asked for. The
    // record keeps no owner stamp and has no unclaimed pieces left to list.
    console.error("claimLead: pieces attached but the record was not stamped", leadId);
  }
  return { ok: true, leadId, items: items.data.length };
}

/** The record saved in one panel or /ask session, if it is under this email. */
export async function claimSession(user: AuthUser, sessionId: string): Promise<ClaimResult> {
  if (!isUuid(sessionId)) return { ok: false, why: "not-found" };
  const s = await selectRows("assistant_sessions", `id=eq.${sessionId}&select=email_id&limit=1`);
  if (!s.ok || !s.data) return { ok: false, why: "failed" };
  const leadId = s.data[0]?.email_id;
  if (!isUuid(leadId)) return { ok: false, why: "not-found" };
  return claimLead(user, leadId);
}

export interface FoundRecord {
  leadId: string;
  savedAt: string | null;
  pieces: { kind: Kind; karat: LedgerKarat; grams: number | null }[];
}

/** Unclaimed records with pieces under the verified email, minus ignored ones. */
export async function alsoFound(user: AuthUser, row: LedgerRow | null): Promise<FoundRecord[]> {
  const email = encodeURIComponent(user.email);
  const leads = await selectRows("leads", `email=eq.${email}&user_id=is.null&select=id,persona_hints&limit=50`);
  const skip = new Set(row?.hints.dismissed ?? []);
  const ids = (leads.data ?? [])
    .filter((l) => !(l.persona_hints as { spam?: unknown } | null)?.spam)
    .map((l) => String(l.id))
    .filter((id) => isUuid(id) && !skip.has(id));
  if (ids.length === 0) return [];
  const items = await selectRows(
    "lead_items",
    `lead_id=in.(${ids.join(",")})&user_id=is.null&select=lead_id,kind,karat,est_grams,created_at&order=created_at.asc&limit=500`
  );
  const byLead = new Map<string, FoundRecord>();
  for (const it of items.data ?? []) {
    const leadId = String(it.lead_id);
    const rec = byLead.get(leadId) ?? { leadId, savedAt: String(it.created_at), pieces: [] };
    rec.pieces.push({
      kind: isValidKind(it.kind) ? it.kind : "other",
      karat: toLedgerKarat(it.karat),
      grams: it.est_grams === null || it.est_grams === undefined ? null : cleanGrams(Number(it.est_grams)),
    });
    byLead.set(leadId, rec);
  }
  return [...byLead.values()].sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
}

/** Remember records the person chose to ignore, so they are not listed again. */
export async function dismissLeads(user: AuthUser, leadIds: string[]): Promise<LedgerRow | null> {
  const ensured = await ensureLedgerRow(user);
  if (!ensured) return null;
  return mutateHints(ensured.row.id, (h) => {
    h.dismissed = [...new Set([...h.dismissed, ...leadIds.filter(isUuid)])].slice(-200);
  });
}

// ── value-update preference ───────────────────────────────────────────────

export async function setUpdates(
  user: AuthUser,
  want: { move5?: unknown; monthly?: unknown }
): Promise<LedgerUpdates | null> {
  const ensured = await ensureLedgerRow(user);
  if (!ensured) return null;
  const now = new Date().toISOString();
  // Read the price before touching the row, so the row's read and write stay adjacent.
  const price = want.move5 === true ? await ledgerSpot() : null;

  const saved = await mutateHints(
    ensured.row.id,
    (h) => {
      const u = h.updates;
      if (typeof want.move5 === "boolean" && want.move5 !== u.move5) {
        u.move5 = want.move5;
        if (want.move5) {
          // With no usable price today the baseline stays empty, and the
          // daily step sets it on its first run with a fresh price.
          u.baseline_spot = price && !price.stale ? price.spot : null;
          u.baseline_at = price && !price.stale ? now : null;
        }
      }
      if (typeof want.monthly === "boolean" && want.monthly !== u.monthly) {
        u.monthly = want.monthly;
        if (want.monthly) u.monthly_since = now;
      }
      if (u.move5 || u.monthly) u.unsubscribed_at = null;
      u.changed_at = now;
    },
    (h) => ({ ...consent(h), ...(h.updates.move5 || h.updates.monthly ? { consent_at: now } : {}) })
  );
  return saved ? saved.hints.updates : null;
}

/**
 * Change stored update fields on one ledger row (a send checkpoint, a first
 * baseline, an unsubscribe). `still` is checked against the row as it is at
 * the moment of writing; when it says no, nothing is written.
 */
export async function patchUpdates(
  rowId: string,
  patch: Partial<LedgerUpdates>,
  still?: (u: LedgerUpdates) => boolean
): Promise<boolean> {
  const saved = await mutateHints(
    rowId,
    (h) => {
      if (still && !still(h.updates)) return false;
      h.updates = { ...h.updates, ...patch };
    },
    consent
  );
  return saved !== null;
}

// ── the signed-in home, in one read ───────────────────────────────────────

export interface LedgerHome {
  email: string;
  spot: number | null;
  spotAsOf: string | null;
  priceStale: boolean;
  pieces: (Omit<ValuedPiece, "photoPath"> & { photoUrl: string | null })[];
  total: LedgerTotal;
  history: { d: string; v: number }[];
  alsoFound: FoundRecord[];
  updates: { move5: boolean; monthly: boolean };
}

export async function loadLedger(user: AuthUser): Promise<LedgerHome | null> {
  const found = await findLedgerRow(user.id);
  if (!found.ok) return null;
  const row = found.row;
  const inputs = await piecesFor(user.id, row?.hints.names ?? {});
  if (!inputs) return null;

  const [{ spot, asOf, stale }, days, others] = await Promise.all([
    ledgerSpot(),
    spotHistory(),
    alsoFound(user, row),
  ]);
  const valued = inputs.map((p) => valuePiece(p, stale ? 0 : spot));
  const pieces = await Promise.all(
    valued.map(async ({ photoPath, ...p }) => ({
      ...p,
      photoUrl: photoPath ? await signObjectUrl("ask-photos", photoPath, 600) : null,
    }))
  );

  return {
    email: user.email,
    spot: stale ? null : spot,
    spotAsOf: spot ? asOf : null,
    priceStale: stale,
    pieces,
    total: totalOf(valued),
    history: totalHistory(inputs, days),
    alsoFound: others,
    updates: { move5: row?.hints.updates.move5 ?? false, monthly: row?.hints.updates.monthly ?? false },
  };
}

/** Today's price per gram by karat, for the signed-out page. Null when there is no fresh stored price. */
export async function perGramTable(): Promise<{
  asOf: string;
  spot: number;
  rows: { karat: SolidKarat; purity: number; perGram: number }[];
} | null> {
  const { spot, asOf, stale } = await ledgerSpot();
  if (stale) return null;
  return {
    asOf,
    spot: cents(spot),
    rows: SOLID_KARATS.map((karat) => ({ karat, purity: PURITY[karat], perGram: cents(perGram(karat, spot)) })),
  };
}
