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
 * A name that carries a plated or gold-filled mark (14K GP, 1/20 GF, HGE,
 * "gold filled", vermeil). Narrower than PLATED_MARK in src/lib/ask/llm.ts,
 * which reads stamps: names are free text, and "nameplate" is a real piece.
 */
const PLATED_NAME =
  /\b\d{1,2}\s*kt?\.?\s*(gp|gf|gep|ge|hge|rgp)\b|\b(gp|gf|gep|hge|rgp|kgp)\b|\bplated\b|gold[\s-]?filled|\bvermeil\b|\brolled gold\b|\b1\s*\/\s*(5|10|20|40)\b/i;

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
  return Math.round(n * 100) / 100;
}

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
    shareLow: now ? cents(now.low) : null,
    shareHigh: now ? cents(now.high) : null,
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
  spot: number;
  asOf: string;
  /** true when there is no price, or the newest one is over 72 hours old */
  stale: boolean;
}

export async function ledgerSpot(): Promise<LedgerSpot> {
  const { spot, asOf } = await getSpot();
  const stale = !spot || Date.now() - Date.parse(asOf) > STALE_AFTER_MS;
  return { spot, asOf, stale };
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

export async function getLedgerRow(userId: string): Promise<LedgerRow | null> {
  const res = await selectRows("leads", `user_id=eq.${userId}&${LEDGER_ROW}&order=id.asc&limit=1`);
  return res.ok && res.data?.[0] ? toRow(res.data[0]) : null;
}

export async function getLedgerRowById(id: string): Promise<LedgerRow | null> {
  if (!isUuid(id)) return null;
  const res = await selectRows("leads", `id=eq.${id}&${LEDGER_ROW}&limit=1`);
  return res.ok && res.data?.[0] ? toRow(res.data[0]) : null;
}

/** Every ledger row with an update option on (the cron step's starting list). */
export async function ledgerRowsWithUpdates(): Promise<LedgerRow[]> {
  const res = await selectRows(
    "leads",
    `${LEDGER_ROW}&user_id=not.is.null&or=(persona_hints->updates->>move5.eq.true,persona_hints->updates->>monthly.eq.true)&limit=1000`
  );
  return (res.data ?? []).map(toRow);
}

/** The person's ledger row, created on first use. */
export async function ensureLedgerRow(user: AuthUser): Promise<{ row: LedgerRow; created: boolean } | null> {
  const existing = await getLedgerRow(user.id);
  if (existing) return { row: existing, created: false };
  const hints = readHints({ created_at: new Date().toISOString() });
  const ins = await insertRow("leads", {
    email: user.email,
    user_id: user.id,
    consent_marketing: false,
    source_property: "offramp",
    persona_hints: hints,
  });
  if (!ins.ok || !ins.data?.[0]) return null;
  return { row: toRow(ins.data[0]), created: true };
}

async function saveHints(row: LedgerRow, extra: Record<string, unknown> = {}): Promise<boolean> {
  const res = await updateRows("leads", `id=eq.${row.id}&user_id=eq.${row.userId}`, {
    persona_hints: row.hints,
    ...extra,
  });
  return res.ok;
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
    `user_id=eq.${userId}&select=${ITEM_COLS}&order=created_at.desc&limit=200`
  );
  if (!res.ok || !res.data) return null;
  return res.data.map((r) => toPiece(r, names));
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

/** Add a piece by karat and (optionally) grams. */
export async function addPiece(user: AuthUser, fields: PieceFields): Promise<{ id: string } | { error: string }> {
  const karat = fields.karat === "plated" ? "plated" : toLedgerKarat(fields.karat);
  if (fields.karat !== "not-sure" && karat === "not-sure") return { error: "Pick a karat." };
  const grams = cleanGrams(fields.grams);
  const name = cleanName(fields.name);

  const ensured = await ensureLedgerRow(user);
  if (!ensured) return { error: "Could not open your ledger." };
  const { row } = ensured;

  const count = await selectRows("lead_items", `user_id=eq.${user.id}&select=id&limit=200`);
  if ((count.data?.length ?? 0) >= 200) return { error: "A ledger holds up to 200 pieces." };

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
  if (name) {
    row.hints.names[id] = name;
    await saveHints(row);
  }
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
    const karat = fields.karat === "plated" ? "plated" : toLedgerKarat(fields.karat);
    if (fields.karat !== "not-sure" && karat === "not-sure") return { error: "Pick a karat." };
    patch.karat = karat;
  }
  if (fields.grams !== undefined) {
    const blank = fields.grams === null || fields.grams === "";
    const grams = cleanGrams(fields.grams);
    if (!blank && grams === null) return { error: "Enter the weight in grams, for example 6.2." };
    patch.est_grams = grams;
  }
  if (Object.keys(patch).length > 0) {
    const upd = await updateRows("lead_items", `id=eq.${id}&user_id=eq.${user.id}`, patch);
    if (!upd.ok) return { error: "Could not save that change." };
  }

  if (fields.name !== undefined) {
    const ensured = await ensureLedgerRow(user);
    if (!ensured) return { error: "Could not save the name." };
    const name = cleanName(fields.name);
    if (name) ensured.row.hints.names[id] = name;
    else delete ensured.row.hints.names[id];
    if (!(await saveHints(ensured.row))) return { error: "Could not save the name." };
  }
  return { ok: true };
}

/** Remove a piece, its name and its stored photo. */
export async function removePiece(user: AuthUser, id: string): Promise<{ ok: true } | { error: string }> {
  const own = await ownPiece(user.id, id);
  if (!own) return { error: "That piece isn't in your ledger." };
  const del = await deleteRows("lead_items", `id=eq.${id}&user_id=eq.${user.id}`);
  if (!del.ok) return { error: "Could not remove that piece." };
  if (typeof own.photo_url === "string" && own.photo_url) await deleteObject("ask-photos", own.photo_url);
  const row = await getLedgerRow(user.id);
  if (row && row.hints.names[id]) {
    delete row.hints.names[id];
    await saveHints(row);
  }
  return { ok: true };
}

// ── claiming saved records ────────────────────────────────────────────────
//
// A record is attached only when (a) it was saved under the email this
// person has just proven they own, and (b) they point at it: either it is
// the save they came from (the session in their link) or they pick it from
// the "also found under this email" list. Nothing else is attached, so a
// record someone else saved under the same address stays out of the ledger
// until its owner chooses it.

/** Attach one unclaimed record saved under the verified email. Returns pieces attached. */
export async function claimLead(user: AuthUser, leadId: string): Promise<number | null> {
  if (!isUuid(leadId)) return null;
  const email = encodeURIComponent(user.email);
  const lead = await updateRows("leads", `id=eq.${leadId}&email=eq.${email}&user_id=is.null`, {
    user_id: user.id,
  });
  if (!lead.ok || !lead.data || lead.data.length === 0) return null;
  const items = await updateRows("lead_items", `lead_id=eq.${leadId}&user_id=is.null`, { user_id: user.id });
  return items.data?.length ?? 0;
}

/** The record saved in one panel or /ask session, if it is under this email. */
export async function claimSession(
  user: AuthUser,
  sessionId: string
): Promise<{ leadId: string; items: number } | null> {
  if (!isUuid(sessionId)) return null;
  const s = await selectRows("assistant_sessions", `id=eq.${sessionId}&select=email_id&limit=1`);
  const leadId = s.data?.[0]?.email_id;
  if (!isUuid(leadId)) return null;
  const items = await claimLead(user, leadId);
  return items === null ? null : { leadId, items };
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
export async function dismissLeads(user: AuthUser, leadIds: string[]): Promise<boolean> {
  const ensured = await ensureLedgerRow(user);
  if (!ensured) return false;
  const set = new Set([...ensured.row.hints.dismissed, ...leadIds.filter(isUuid)]);
  ensured.row.hints.dismissed = [...set].slice(-200);
  return saveHints(ensured.row);
}

// ── value-update preference ───────────────────────────────────────────────

export async function setUpdates(
  user: AuthUser,
  want: { move5?: unknown; monthly?: unknown }
): Promise<LedgerUpdates | null> {
  const ensured = await ensureLedgerRow(user);
  if (!ensured) return null;
  const { row } = ensured;
  const u = row.hints.updates;
  const now = new Date().toISOString();

  if (typeof want.move5 === "boolean" && want.move5 !== u.move5) {
    u.move5 = want.move5;
    if (want.move5) {
      const { spot, stale } = await ledgerSpot();
      u.baseline_spot = stale ? null : spot;
      u.baseline_at = stale ? null : now;
    }
  }
  if (typeof want.monthly === "boolean" && want.monthly !== u.monthly) {
    u.monthly = want.monthly;
    if (want.monthly) u.monthly_since = now;
  }
  if (u.move5 || u.monthly) u.unsubscribed_at = null;
  u.changed_at = now;

  const on = u.move5 || u.monthly;
  const ok = await saveHints(row, { consent_marketing: on, ...(on ? { consent_at: now } : {}) });
  return ok ? u : null;
}

/** Record the outcome of a cron send, or an unsubscribe. */
export async function patchUpdates(row: LedgerRow, patch: Partial<LedgerUpdates>): Promise<boolean> {
  row.hints.updates = { ...row.hints.updates, ...patch };
  const on = row.hints.updates.move5 || row.hints.updates.monthly;
  return saveHints(row, { consent_marketing: on });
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
  const row = await getLedgerRow(user.id);
  const inputs = await piecesFor(user.id, row?.hints.names ?? {});
  if (!inputs) return null;

  const [{ spot, asOf, stale }, days, found] = await Promise.all([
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
    alsoFound: found,
    updates: { move5: row?.hints.updates.move5 ?? false, monthly: row?.hints.updates.monthly ?? false },
  };
}

/** Today's price per gram by karat, for the signed-out page. Null when the price is stale. */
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
