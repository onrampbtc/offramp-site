/*
  Offramp's own HubSpot (account 246721963, NA2). Never Onramp's.

  Every real intake is saved to Supabase first, then copied here through
  HubSpot's form-submission endpoint. That endpoint takes the account id and
  a form id, both public, so no API key lives in this app. HubSpot then
    - creates or updates the contact (email, name, phone, reason, details),
    - emails the form's notification list (the Offramp mailbox).

  Supabase stays the source of truth: a failure here never fails the form,
  and spam is never sent.

  The form is "Website intake" in HubSpot (created Dec 29 2026). Its fields:
    email, firstname, lastname, phone, zip, message   (HubSpot defaults)
    reason_for_inquiry, intake_source, intake_type    (custom, single-line)
  It has "create new contacts" on, reCAPTCHA off (it would block this
  server-side post), and notifies michael@offrampgold.com on each submission.
  HubSpot ignores a field that isn't a contact property; it doesn't reject it.
  A 200 from HubSpot means "received", not "kept": its spam filter can still
  quarantine a submission (Forms > this form > Spam). Check there if a lead is
  in Supabase with hubspot_at set but missing from HubSpot.

  What limits abuse (Dec 29 2026 review):
    - From this site: spam-tagged intakes are never sent, and recordIntake
      holds the hand-off once alerts pass the hourly or daily cap or one
      address keeps writing (intakeHold in src/lib/notify.ts).
    - The page a visitor was on is reduced to a plain path before it is put
      in a link HubSpot shows the owner.
    - Not from here: the endpoint accepts a post from anyone who knows the two
      ids below, with no key, and this repository is public. Only HubSpot's
      own spam filter stands in front of that. To close it, keep the form id
      in the HUBSPOT_FORM_GUID environment variable only (new form, old one
      deleted), or move this hand-off to a private-app token.
*/

import { BUYING_OPEN } from "@/lib/business";
import { pagePath } from "@/lib/intake";

const PORTAL = process.env.HUBSPOT_PORTAL_ID ?? "246721963";
const FORM = process.env.HUBSPOT_FORM_GUID ?? "6dcbedca-af8a-4373-ae64-25626bdde575";
const HOSTS: Record<string, string> = {
  offramp: "offrampgold.com",
  goldbuyer: "goldbuyer.io",
  goldvsbitcoin: "goldvsbitcoin.org",
};

/** Why the person got in touch, in plain words. The forms may send their own. */
export const REASONS: Record<string, string> = {
  "kit-request": BUYING_OPEN
    ? "Wants to sell (asked for a mail-in kit)"
    : "Wants to sell (joined the mail-in waiting list)",
  inquiry: "Sent a note or photos",
  "ask-lead": "Saved a value estimate",
  newsletter: "Newsletter signup",
  "ledger-waitlist": "Gold Ledger waitlist",
  "price-alert": "Asked for a price alert",
};

export function isHubSpotConfigured(): boolean {
  return /^[0-9a-f-]{36}$/i.test(FORM);
}

type Field = { objectTypeId: "0-1"; name: string; value: string };

async function submit(fields: Field[], context: Record<string, string>): Promise<{ ok: boolean; rejected: string[] }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const res = await fetch(`https://api-na2.hsforms.com/submissions/v3/integration/submit/${PORTAL}/${FORM}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields, context }),
      signal: ctl.signal,
    });
    if (res.ok) return { ok: true, rejected: [] };
    const body = await res.text();
    console.error("HubSpot submit failed:", res.status, body.slice(0, 600));
    const rejected = Array.from(body.matchAll(/fields\.([a-z0-9_]+)/gi)).map((m) => m[1]);
    return { ok: false, rejected };
  } catch (e) {
    console.error("HubSpot submit threw:", e);
    return { ok: false, rejected: [] };
  } finally {
    clearTimeout(timer);
  }
}

const CORE = new Set(["email", "firstname", "lastname", "phone", "message"]);
// Shown in their own fields, or not for a CRM note (photo paths stay in Supabase).
const SKIP = new Set(["name", "firstName", "lastName", "phone", "zip", "reason", "page", "photos", "consentMarketing", "email"]);

/**
 * Copy one intake to HubSpot. Returns true when HubSpot accepted it.
 * `payload` is the same object saved in leads.persona_hints.
 */
export async function sendToHubSpot(
  type: string,
  email: string,
  payload: Record<string, unknown>,
  ctx: { site?: string; leadId?: string | null } = {}
): Promise<boolean> {
  if (!isHubSpotConfigured() || !email) return false;

  const s = (k: string) => (typeof payload[k] === "string" ? (payload[k] as string).trim() : "");
  const site = ctx.site && HOSTS[ctx.site] ? ctx.site : "offramp";
  const name = s("name");
  const first = s("firstName") || name.split(" ")[0] || "";
  const last = s("lastName") || name.split(" ").slice(1).join(" ");
  const reason = s("reason") || REASONS[type] || type;
  const page = pagePath(payload.page);
  const photos = Array.isArray(payload.photos) ? payload.photos.length : 0;

  const details = Object.entries(payload)
    .filter(([k, v]) => !SKIP.has(k) && v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`);
  const message = [
    `${reason} · ${HOSTS[site]}${page}`,
    ...details,
    photos ? `photos: ${photos} (open offrampgold.com/admin to see them)` : "",
    ctx.leadId ? `lead id: ${ctx.leadId}` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);

  const pairs: [string, string][] = [
    ["email", email],
    ["firstname", first],
    ["lastname", last],
    ["phone", s("phone")],
    ["zip", s("zip")],
    ["message", message],
    ["reason_for_inquiry", reason],
    ["intake_source", `${HOSTS[site]}${page}`],
    ["intake_type", type],
  ];
  let fields: Field[] = pairs.filter(([, v]) => v).map(([n, v]) => ({ objectTypeId: "0-1", name: n, value: v }));
  // HubSpot quarantines a submission whose page is on a domain it doesn't know
  // ("Unregistered Site Domain"), and still answers 200. Found Dec 29 with a
  // goldbuyer.io test. So the page is always reported on offrampgold.com, where
  // this request really comes from; the true site and page are in intake_source.
  const context = {
    pageUri: site === "offramp" ? `https://offrampgold.com${page || "/"}` : "https://offrampgold.com/panel",
    pageName: `${REASONS[type] ?? type} (${HOSTS[site]})`,
  };

  let r = await submit(fields, context);
  if (r.ok) return true;
  // Drop what HubSpot refused and try again; last resort is the default fields.
  if (r.rejected.length) {
    fields = fields.filter((f) => !r.rejected.includes(f.name));
    r = await submit(fields, context);
    if (r.ok) return true;
  }
  r = await submit(fields.filter((f) => CORE.has(f.name)), context);
  return r.ok;
}

/* ─────────────────────────────────────────────────────────────────────────
   Older, token-based path (kept as it was). /api/kit-request and
   /api/newsletter call upsertContact; it does nothing unless
   HUBSPOT_PRIVATE_APP_TOKEN is set. The form path above needs no token and
   covers every intake, so the token is optional.
   ───────────────────────────────────────────────────────────────────────── */

const HUBSPOT_API = "https://api.hubspot.com/crm/v3/objects/contacts";

export type HubSpotContact = {
  email: string;
  firstname?: string;
  lastname?: string;
  // free-form extra properties (must exist in the HubSpot portal as contact properties)
  [key: string]: string | undefined;
};

export type UpsertResult =
  | { ok: true; skipped: true }
  | { ok: true; skipped?: false; id: string }
  | { ok: false; error: string };

export function isHubSpotTokenConfigured(): boolean {
  return Boolean(process.env.HUBSPOT_PRIVATE_APP_TOKEN);
}

/**
 * Create or update a HubSpot contact by email. Idempotent.
 * No-ops (returns skipped:true) when no token is configured.
 */
export async function upsertContact(
  contact: HubSpotContact
): Promise<UpsertResult> {
  const token = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
  if (!token) {
    return { ok: true, skipped: true };
  }

  const { email, ...rest } = contact;
  const properties: Record<string, string> = { email };
  for (const [k, v] of Object.entries(rest)) {
    if (typeof v === "string" && v.length > 0) properties[k] = v;
  }

  try {
    // Upsert: try create; if the contact already exists (409), patch by email.
    const res = await fetch(HUBSPOT_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ properties }),
    });

    if (res.status === 409) {
      // Already exists — update by email identifier.
      const patch = await fetch(
        `${HUBSPOT_API}/${encodeURIComponent(email)}?idProperty=email`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ properties }),
        }
      );
      if (!patch.ok) {
        return { ok: false, error: `HubSpot patch failed: ${patch.status}` };
      }
      const data = (await patch.json()) as { id: string };
      return { ok: true, id: data.id };
    }

    if (!res.ok) {
      return { ok: false, error: `HubSpot create failed: ${res.status}` };
    }

    const data = (await res.json()) as { id: string };
    return { ok: true, id: data.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "HubSpot request failed",
    };
  }
}
