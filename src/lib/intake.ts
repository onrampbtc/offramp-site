/*
  Intake guards shared by every public form route.

  Why this exists (Dec 2026 audit): the forms were probed by scanners —
  objects and arrays posted as "firstName", SQL/NoSQL/header-injection
  strings, disposable inboxes, and spoofed X-Forwarded-For headers to dodge
  rate limits. Real sellers were mixed in with that noise and nobody was
  alerted. These helpers keep real leads flowing and tag the rest as spam
  (stored, never emailed) instead of silently dropping anything.

  Dec 29 2026 security review added: crossSite (other sites can't post our
  forms from a visitor's browser), pagePath, maskEmail, the model spend cap,
  cronAuthorized, and stripJpegMetadata.
*/

import { timingSafeEqual } from "crypto";
import { isSupabaseConfigured, selectRows } from "@/lib/supabase";

/** Accept only real strings; strip control characters (incl. CR/LF) and cap length. */
export function str(v: unknown, max = 200): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Multi-line text (notes): keep newlines, strip other control chars. */
export function text(v: unknown, max = 2000): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, max);
}

const EMAIL_RE = /^[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[a-z]{2,}$/i;

export function email(v: unknown): string {
  const e = str(v, 254).toLowerCase();
  return EMAIL_RE.test(e) ? e : "";
}

// Throwaway inboxes and reserved/test domains seen in the probe traffic,
// plus the common disposable providers. Real sellers rarely use these.
const DISPOSABLE = new Set([
  "mailinator.com", "maildrop.cc", "mail.tm", "mailto.plus", "guerrillamail.com",
  "guerrillamail.net", "sharklasers.com", "grr.la", "10minutemail.com", "tempmail.com",
  "temp-mail.org", "yopmail.com", "trashmail.com", "getnada.com", "dispostable.com",
  "euploading.com", "maxxspace.com", "flowable.me", "ilovemail.me", "pacificmailbox.invalid",
  "throwawaymail.com", "fakeinbox.com", "mintemail.com", "emailondeck.com", "mohmal.com",
  "tempr.email", "discard.email", "spam4.me", "inboxkitten.com", "burnermail.io",
]);
const RESERVED_TLD = /\.(invalid|test|example|localhost|local)$/i;
const RESERVED_DOMAIN = /(^|\.)example\.(com|org|net)$/i;
const PROBE_LOCAL = /(probe|pentest|canary|hunter|victim|xss|sqli|inject|test-?\d|rlprobe|enum-)/i;

export type SpamReason =
  | "disposable-email"
  | "reserved-domain"
  | "probe-pattern"
  | "honeypot"
  | "bad-zip"
  | "non-us"
  | null;

/** Classify an email address. Returns a reason when it is almost certainly not a real seller. */
export function emailSpamReason(e: string): SpamReason {
  const [local, domain = ""] = e.split("@");
  if (DISPOSABLE.has(domain)) return "disposable-email";
  if (RESERVED_TLD.test(domain) || RESERVED_DOMAIN.test(domain)) return "reserved-domain";
  if (PROBE_LOCAL.test(local)) return "probe-pattern";
  return null;
}

export const US_STATES = new Set([
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY",
  "LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH",
  "OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","PR",
]);

export function usState(v: unknown): string {
  const s = str(v, 20).toUpperCase();
  return US_STATES.has(s) ? s : "";
}

/** 5-digit US ZIP (ZIP+4 accepted, normalized to 5). */
export function usZip(v: unknown): string {
  const z = str(v, 12);
  const m = z.match(/^(\d{5})(?:-\d{4})?$/);
  return m && m[1] !== "00000" ? m[1] : "";
}

export function phone(v: unknown): string {
  const raw = str(v, 30);
  const digits = raw.replace(/\D/g, "");
  // Digits only, with one leading "+" kept when the person typed one.
  return digits.length >= 10 && digits.length <= 15 ? (raw.startsWith("+") ? "+" : "") + digits : "";
}

/** True for a JSON object. A body of null, a number, a string or a list is valid JSON and would otherwise crash a route. */
export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Honeypot: a hidden "company" field real people never fill. */
export function honeypotTripped(body: Record<string, unknown>): boolean {
  return typeof body.company === "string" && body.company.trim().length > 0;
}

/**
 * Client IP for rate limiting. On Vercel, x-real-ip is set by the platform;
 * a client-supplied X-Forwarded-For prefix cannot be trusted on its own.
 */
export function clientIp(request: Request): string {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ??
    "unknown"
  );
}

/**
 * Per-instance sliding-window limiter. Best effort only: each serverless
 * instance keeps its own counts and a cold start resets them, so a burst
 * spread over instances or addresses gets through. The guards that hold
 * across instances read the database: the model spend cap below and the
 * alert cap in notify.ts.
 */
export function makeLimiter(max: number, windowMs = 60_000) {
  const hits = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    const limited = recent.length >= max;
    if (!limited) recent.push(now);
    hits.set(key, recent);
    if (hits.size > 10_000) hits.clear();
    return limited;
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A well-formed uuid, or "" (ids from the client are never used unchecked). */
export function uuid(v: unknown): string {
  return typeof v === "string" && UUID_RE.test(v) ? v.toLowerCase() : "";
}

/**
 * A site path such as "/calculators/14k", or "". The page a visitor was on is
 * sent by the browser and ends up in links the owner sees (HubSpot, alerts),
 * so anything that isn't a plain path is dropped: "@evil.example/x" appended
 * to "https://offrampgold.com" would read as a link to another site.
 */
export function pagePath(v: unknown): string {
  const p = str(v, 120);
  return /^\/[A-Za-z0-9\-._~/]*$/.test(p) && !p.startsWith("//") ? p : "";
}

/** "alex@gmail.com" -> "a***@gmail.com", for logs. */
export function maskEmail(e: string | null | undefined): string {
  if (!e) return "";
  const at = e.lastIndexOf("@");
  return at < 1 ? "***" : `${e[0]}***${e.slice(at)}`;
}

/**
 * True when a browser sent this request from a page on another site.
 *
 * The forms are only ever posted by our own pages (the panel on the sister
 * sites is an iframe of offrampgold.com, so it is same-origin too). Without
 * this check any web page can make its visitors' browsers post to these
 * routes as text/plain, which skips the CORS preflight and hands an attacker
 * as many client addresses as it has visitors. Requests with no Origin header
 * (curl, scripts, server to server) pass: this is not a bot check.
 */
export function crossSite(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return !host || new URL(origin).host !== host;
  } catch {
    return true; // "null" and other unparseable origins
  }
}

function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Scheduled routes. With CRON_SECRET set (Vercel then sends it as a Bearer
 * token) only that token is accepted. Without it, production accepts only
 * Vercel's cron user agent and says so in the log: a caller can copy that
 * header, so this is a stopgap that keeps the price feed running, not a lock.
 * Set CRON_SECRET in Vercel to close it.
 */
export function cronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (secret) return sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
  if (process.env.NODE_ENV !== "production") return true;
  console.error("CRON_SECRET is not set: scheduled routes are open to anyone who copies the cron user agent.");
  return (request.headers.get("user-agent") ?? "").startsWith("vercel-cron/");
}

/* ── model spend cap ────────────────────────────────────────────────────────
   /api/ask/vision and /api/ask/chat pay a model per call. Every call's cost is
   written to assistant_messages.cost_cents, so the last 24 hours can be added
   up from the database, which every instance shares. Over the cap the routes
   stop calling the model (cached answers and the hand-entered estimate keep
   working). ASK_DAILY_BUDGET_CENTS, default 300 ($3 a day).
   The provider's own monthly spend limit is the backstop; set one there too. */

const DAILY_BUDGET_CENTS = Number(process.env.ASK_DAILY_BUDGET_CENTS) > 0 ? Number(process.env.ASK_DAILY_BUDGET_CENTS) : 300;
const SPEND_ROWS = 1000;
let spend: { at: number; cents: number } | null = null;

/** Model spend over the last 24 hours, in cents. Cached for 30 seconds per instance. */
export async function modelSpendCents(): Promise<number> {
  const now = Date.now();
  if (spend && now - spend.at < 30_000) return spend.cents;
  if (!isSupabaseConfigured()) return 0;
  const since = new Date(now - 24 * 3600 * 1000).toISOString();
  const res = await selectRows(
    "assistant_messages",
    `select=cost_cents&cost_cents=gt.0&created_at=gte.${encodeURIComponent(since)}&limit=${SPEND_ROWS}`
  );
  if (!res.ok || !res.data) return spend?.cents ?? 0; // can't read: don't block real visitors
  // A full page means there is more than we read: treat that as over any cap.
  const cents =
    res.data.length >= SPEND_ROWS
      ? Number.MAX_SAFE_INTEGER
      : res.data.reduce((sum, r) => sum + (Number(r.cost_cents) || 0), 0);
  spend = { at: now, cents };
  return cents;
}

export async function overModelBudget(): Promise<boolean> {
  try {
    return (await modelSpendCents()) >= DAILY_BUDGET_CENTS;
  } catch {
    return false;
  }
}

/** Count a call just made, so this instance sees it before the next database read. */
export function addModelSpend(cents: number): void {
  if (spend && Number.isFinite(cents)) spend.cents += cents;
}

/* ── photos ─────────────────────────────────────────────────────────────── */

/**
 * Remove the parts of a JPEG that can say where and on what it was taken:
 * EXIF and XMP (APP1), IPTC (APP13), the other APPn blocks and comments.
 * JFIF (APP0), colour profiles (APP2) and Adobe's colour marker (APP14) stay,
 * so the picture looks the same. Our own pages already redraw every photo on
 * a canvas, which drops all of this; a file posted straight to the API would
 * otherwise be stored as sent. Returns null when the bytes are not a JPEG we
 * can walk, and the caller rejects the upload.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array | null {
  const n = bytes.length;
  if (n < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const keep: Uint8Array[] = [bytes.subarray(0, 2)];
  const done = () => {
    const out = new Uint8Array(keep.reduce((sum, part) => sum + part.length, 0));
    let at = 0;
    for (const part of keep) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  };
  let sawScan = false;
  let i = 2;
  while (i + 1 < n) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte before a marker
      continue;
    }
    if (marker === 0xd9) {
      // End of image. Anything after it (a second embedded picture, say) is dropped.
      if (!sawScan) return null;
      keep.push(bytes.subarray(i, i + 2));
      return done();
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) return null;
    if (i + 3 >= n) return null;
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    const end = i + 2 + len;
    if (len < 2 || end > n) return null;
    const metadata = (marker >= 0xe1 && marker <= 0xef && marker !== 0xe2 && marker !== 0xee) || marker === 0xfe;
    if (!metadata) keep.push(bytes.subarray(i, end));
    i = end;
    if (marker === 0xda) {
      // Compressed image data follows the scan header, up to the next real marker.
      sawScan = true;
      let j = i;
      while (j + 1 < n) {
        const next = bytes[j + 1];
        if (bytes[j] === 0xff && next !== 0x00 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) break;
        j += 1;
      }
      if (j + 1 >= n) {
        keep.push(bytes.subarray(i)); // no end marker: keep what there is
        return done();
      }
      keep.push(bytes.subarray(i, j));
      i = j;
    }
  }
  return sawScan ? done() : null;
}
