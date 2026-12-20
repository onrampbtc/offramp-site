/*
  Intake guards shared by every public form route.

  Why this exists (Dec 2026 audit): the forms were probed by scanners —
  objects and arrays posted as "firstName", SQL/NoSQL/header-injection
  strings, disposable inboxes, and spoofed X-Forwarded-For headers to dodge
  rate limits. Real sellers were mixed in with that noise and nobody was
  alerted. These helpers keep real leads flowing and tag the rest as spam
  (stored, never emailed) instead of silently dropping anything.
*/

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
  const digits = str(v, 30).replace(/[^\d+]/g, "");
  return digits.length >= 10 && digits.length <= 15 ? digits : "";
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

/** Per-instance sliding-window limiter. Best effort; the real guard is spam tagging. */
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
