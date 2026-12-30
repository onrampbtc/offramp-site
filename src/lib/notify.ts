import { insertRow, isSupabaseConfigured, selectRows, updateRows } from "@/lib/supabase";
import { sendToHubSpot } from "@/lib/hubspot";
import { maskEmail, type SpamReason } from "@/lib/intake";
import { BUYING_OPEN, HOURS, PHONE_DISPLAY } from "@/lib/business";

/*
  Intake spine: every form submission (kit, inquiry, newsletter, ledger
  waitlist, ask lead, price alert) is
    (1) persisted to Supabase (leads + ask_events) — always, spam included,
    (2) emailed to the owner's inbox with reply-to = the customer,
    (3) acknowledged to the customer (kit requests and inquiries only), and
    (4) copied to Offramp's HubSpot (src/lib/hubspot.ts), which also emails
        its own notification to the Offramp mailbox.
  Steps 2-4 skip anything tagged as spam. 2-3 are env-gated on
  RESEND_API_KEY; 4 needs no key. Persistence never depends on them.
  What got through is written back to the lead: owner_emailed_at, hubspot_at.

  Alert caps (Dec 29 2026): steps 2-4 also stop, and the lead is marked
  held, when alerts are arriving faster than a person could read them or one
  address keeps writing. See intakeHold below. Held leads are saved like any
  other and show in /admin; nothing is dropped.

  Env: RESEND_API_KEY, RESEND_FROM (verified sender on offrampgold.com),
  INTAKE_INBOX (comma-separated owner addresses).
*/

const INBOX = (process.env.INTAKE_INBOX ?? "hello@offrampgold.com")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const FROM = process.env.RESEND_FROM ?? "Offramp <hello@offrampgold.com>";

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface EmailInput {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Extra mail headers, e.g. List-Unsubscribe for one-click unsubscribe. */
  headers?: Record<string, string>;
}

/** Send through Resend. Returns false (and logs) when not configured or on failure. */
export async function sendEmail(msg: EmailInput): Promise<boolean> {
  if (!isResendConfigured()) {
    console.log(`Email (pending Resend) to=${msg.to.map(maskEmail).join(",")}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: msg.to,
        subject: msg.subject.replace(/[\r\n]+/g, " ").slice(0, 160),
        text: msg.text,
        html: msg.html,
        reply_to: msg.replyTo,
        headers: msg.headers,
      }),
    });
    if (!res.ok) {
      console.error("Resend send failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error("Resend send threw:", e);
    return false;
  }
}

export function ownerInbox(): string[] {
  return INBOX;
}

const LABELS: Record<string, string> = {
  "kit-request": BUYING_OPEN ? "Kit request" : "Mail-in waiting list",
  inquiry: "Photo / note inquiry",
  "ask-lead": "Saved estimate",
  newsletter: "Newsletter signup",
  "ledger-waitlist": "Ledger waitlist",
  "price-alert": "Price alert",
};

export interface IntakeOptions {
  spam?: SpamReason;
  /** One-line human summary for the subject, e.g. "Alex · Alexandria, MN · Jewelry". */
  summary?: string;
  /** Customer first name for the acknowledgment email. */
  firstName?: string;
  /** Signed links (photos) to include in the owner email. */
  links?: string[];
  /** Send the customer a confirmation (kit requests, inquiries). */
  acknowledge?: boolean;
  sourceProperty?: string;
  zip?: string | null;
}

/* ── alert caps ─────────────────────────────────────────────────────────────
   Every real intake emails the owner and creates or updates a HubSpot contact,
   so a script posting made-up addresses could bury the mailbox and fill the
   CRM. The per-address limiter in each route is per server instance and can't
   stop that. These caps are counted from the leads table, which every
   instance shares:
     - at most INTAKE_ALERTS_PER_HOUR (20) and INTAKE_ALERTS_PER_DAY (100)
       alerts across all forms; past that, leads are saved and marked
       held: "volume";
     - at most 5 alerts a day for one address; past that, held: "repeat";
     - one customer acknowledgment a day per address, so the form can't be
       used to send a stranger a stream of "we got your request" emails.
   If the count can't be read, nothing is held. */

const num = (v: string | undefined, d: number) => (Number(v) > 0 ? Number(v) : d);
const ALERTS_PER_HOUR = num(process.env.INTAKE_ALERTS_PER_HOUR, 20);
const ALERTS_PER_DAY = num(process.env.INTAKE_ALERTS_PER_DAY, 100);
const ALERTS_PER_ADDRESS_PER_DAY = 5;

export type IntakeHold = { held: "volume" | "repeat" | null; seenToday: boolean };

/** Call before saving the new lead, so the count is of earlier ones only. */
export async function intakeHold(customerEmail: string | null): Promise<IntakeHold> {
  const none: IntakeHold = { held: null, seenToday: false };
  if (!isSupabaseConfigured()) return none;
  try {
    const now = Date.now();
    const dayAgo = new Date(now - 24 * 3600 * 1000).toISOString();
    const hourAgo = new Date(now - 3600 * 1000).toISOString();
    const res = await selectRows(
      "leads",
      `select=email,persona_hints->>received_at,persona_hints->>held` +
        `&persona_hints->>received_at=gte.${encodeURIComponent(dayAgo)}&persona_hints->>spam=is.null&limit=1000`
    );
    if (!res.ok || !res.data) return none;
    let hour = 0;
    let day = 0;
    let sameAddress = 0;
    for (const r of res.data) {
      if (customerEmail && r.email === customerEmail) sameAddress++;
      if (r.held) continue; // held leads sent no alert
      day++;
      if (String(r.received_at ?? "") >= hourAgo) hour++;
    }
    if (sameAddress >= ALERTS_PER_ADDRESS_PER_DAY) return { held: "repeat", seenToday: true };
    if (hour >= ALERTS_PER_HOUR || day >= ALERTS_PER_DAY || res.data.length >= 1000) {
      return { held: "volume", seenToday: sameAddress > 0 };
    }
    return { held: null, seenToday: sameAddress > 0 };
  } catch (e) {
    console.error("intakeHold failed:", e);
    return none;
  }
}

/**
 * Persist + notify. Never throws — a form's success must not depend on plumbing.
 * Returns the new lead id when an email was supplied and the insert succeeded.
 */
export async function recordIntake(
  type: string,
  customerEmail: string | null,
  payload: Record<string, unknown>,
  opts: IntakeOptions = {}
): Promise<string | null> {
  const receivedAt = new Date().toISOString();
  const spam = opts.spam ?? null;
  let leadId: string | null = null;
  const { held, seenToday } = spam ? { held: null, seenToday: false } : await intakeHold(customerEmail);
  const hints = { intake: type, received_at: receivedAt, status: "new", spam, ...payload, ...(held ? { held } : {}) };

  try {
    if (customerEmail) {
      const lead = await insertRow("leads", {
        email: customerEmail,
        consent_marketing: Boolean(payload.consentMarketing) || type === "newsletter",
        consent_at: receivedAt,
        source_property: opts.sourceProperty ?? "offramp",
        zip: opts.zip ?? null,
        persona_hints: hints,
      });
      leadId = lead.ok && lead.data?.[0] ? String(lead.data[0].id) : null;
    }
    await insertRow("ask_events", {
      lead_id: leadId,
      type: `intake:${type}`,
      meta: { spam, received_at: receivedAt },
    });
  } catch (e) {
    console.error(`recordIntake persist (${type}) failed:`, e);
  }

  if (spam) {
    console.log(`Intake tagged spam (${spam}): [${type}] ${maskEmail(customerEmail)}`);
    return leadId;
  }
  if (held) {
    console.warn(`Intake saved without an alert (held: ${held}): [${type}] ${maskEmail(customerEmail)}. See /admin.`);
    return leadId;
  }

  const emailed = await notifyOwner(type, customerEmail, payload, opts, receivedAt);
  if (opts.acknowledge && customerEmail && !seenToday) await acknowledgeCustomer(type, customerEmail, opts.firstName);
  const inHubSpot = customerEmail
    ? await sendToHubSpot(type, customerEmail, { ...payload, zip: opts.zip ?? payload.zip }, { site: opts.sourceProperty, leadId })
    : false;
  await markDelivered(leadId, hints, emailed, inHubSpot);
  return leadId;
}

/** Write back to the lead which alerts actually went out, so Supabase shows it. */
export async function markDelivered(
  leadId: string | null,
  hints: Record<string, unknown>,
  emailed: boolean,
  inHubSpot: boolean
): Promise<void> {
  if (!leadId || (!emailed && !inHubSpot)) return;
  const at = new Date().toISOString();
  try {
    await updateRows("leads", `id=eq.${leadId}`, {
      persona_hints: { ...hints, ...(emailed ? { owner_emailed_at: at } : {}), ...(inHubSpot ? { hubspot_at: at } : {}) },
    });
  } catch (e) {
    console.error("markDelivered failed:", e);
  }
}

async function notifyOwner(
  type: string,
  customerEmail: string | null,
  payload: Record<string, unknown>,
  opts: IntakeOptions,
  receivedAt: string
): Promise<boolean> {
  const label = LABELS[type] ?? type;
  const rows = Object.entries({ email: customerEmail, ...payload })
    .filter(([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0))
    .map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)] as const);

  const text =
    `${label} on offrampgold.com\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    (opts.links?.length ? `\n\nPhotos (links expire in 7 days):\n${opts.links.join("\n")}` : "") +
    `\n\nreceived: ${receivedAt}\nReply to this email to answer the customer directly.\nAll intakes: https://offrampgold.com/admin`;

  const html =
    `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#1d2721">` +
    `<p style="margin:0 0 12px"><b>${esc(label)}</b> on offrampgold.com</p>` +
    `<table style="border-collapse:collapse">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#5b645e;vertical-align:top">${esc(k)}</td><td style="padding:4px 0;white-space:pre-wrap">${esc(v)}</td></tr>`
      )
      .join("")}</table>` +
    (opts.links?.length
      ? `<p style="margin:16px 0 6px"><b>Photos</b> (links expire in 7 days)</p>${opts.links
          .map((l, i) => `<p style="margin:0"><a href="${esc(l)}">Photo ${i + 1}</a></p>`)
          .join("")}`
      : "") +
    `<p style="margin:16px 0 0;color:#5b645e;font-size:13px">Reply to this email to answer the customer directly. <a href="https://offrampgold.com/admin">All intakes</a></p></div>`;

  return sendEmail({
    to: ownerInbox(),
    subject: `${label}${opts.summary ? `: ${opts.summary}` : ""}`,
    text,
    html,
    replyTo: customerEmail ?? undefined,
  });
}

async function acknowledgeCustomer(type: string, to: string, firstName?: string) {
  const hi = firstName ? `Hi ${firstName},` : "Hi,";
  const list = type === "kit-request";
  const what = !list
    ? "We have your note and any photos you sent. A person will look at them and write back with what the gold in them is worth, or a question if we need one."
    : BUYING_OPEN
      ? "We have your request to sell by mail. Before anything ships, a person will write back to confirm your address and what you're sending."
      : "You're on our mail-in waiting list. We aren't buying gold yet, so please don't send anything. A person will read what you told us and reply, and we'll write when mail-in opens.";
  const text =
    `${hi}\n\n${what}\n\nIf it's easier to talk, call or text ${PHONE_DISPLAY}. Our hours are ${HOURS}.\n\n` +
    `You don't have to sell anything.\n\nOfframp, Austin, Texas\nhttps://offrampgold.com`;
  await sendEmail({
    to: [to],
    subject: !list ? "We got your note" : BUYING_OPEN ? "We got your request" : "You're on the waiting list",
    text,
    replyTo: ownerInbox()[0],
  });
}

/** Back-compat for routes that only want the owner email leg. */
export async function emailIntake(type: string, payload: Record<string, unknown>): Promise<boolean> {
  const email = typeof payload.email === "string" ? payload.email : null;
  return notifyOwner(type, email, payload, {}, new Date().toISOString());
}
