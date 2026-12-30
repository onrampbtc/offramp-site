import { NextResponse } from "next/server";
import { selectRows, updateRows, isSupabaseConfigured } from "@/lib/supabase";
import { getSpot } from "@/lib/ask";
import { isResendConfigured, ownerInbox, sendEmail } from "@/lib/notify";
import { cronAuthorized } from "@/lib/intake";
import { runValueUpdates } from "@/lib/ledger-updates";

// Daily (after the spot snapshot): (1) owner digest of the last 24h of real
// intakes plus the count still marked "new"; (2) price alerts whose target
// spot has been reached get one email each. Secured by CRON_SECRET.

export const dynamic = "force-dynamic";

type Hints = Record<string, unknown> & {
  intake?: string;
  received_at?: string;
  status?: string;
  spam?: string | null;
  target?: number;
  alert_fired_at?: string;
};
type Lead = { id: string; email: string; zip: string | null; persona_hints: Hints | null };

const LABEL: Record<string, string> = {
  "kit-request": "Mail-in waiting list",
  inquiry: "Note / photos",
  "ask-lead": "Saved estimate",
  "price-alert": "Price alert",
  newsletter: "Newsletter",
  "ledger-waitlist": "Ledger waitlist",
};

function line(l: Lead): string {
  const h = l.persona_hints ?? {};
  const who = [h.firstName ?? h.name, h.city && h.state ? `${h.city}, ${h.state}` : l.zip].filter(Boolean).join(" · ");
  const what = h.goldType ?? h.note ?? (h.target ? `alert at $${h.target}` : h.pieces ?? "");
  return `• ${LABEL[h.intake ?? ""] ?? h.intake}: ${l.email}${who ? ` (${who})` : ""}${what ? ` — ${String(what).slice(0, 140)}` : ""}`;
}

export async function GET(request: Request) {
  if (!cronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) return NextResponse.json({ skipped: "supabase" });

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const recent = await selectRows(
    "leads",
    `select=id,email,zip,persona_hints&persona_hints->>received_at=gte.${encodeURIComponent(since)}&limit=500`
  );
  const fresh = ((recent.data ?? []) as Lead[]).filter((l) => !l.persona_hints?.spam);

  const open = await selectRows("leads", `select=id,email,zip,persona_hints&persona_hints->>status=eq.new&limit=1000`);
  const unanswered = ((open.data ?? []) as Lead[]).filter(
    (l) => !l.persona_hints?.spam && ["kit-request", "inquiry", "ask-lead"].includes(l.persona_hints?.intake ?? "")
  );

  let digestSent = false;
  if (fresh.length > 0 || unanswered.length > 0) {
    const text =
      `Offramp intake, last 24 hours: ${fresh.length} new\n\n` +
      (fresh.length ? fresh.map(line).join("\n") : "No new submissions.") +
      `\n\nStill marked new (mail-in waiting list, notes, saved estimates): ${unanswered.length}\n` +
      unanswered.slice(0, 15).map(line).join("\n") +
      `\n\nOpen the inbox: https://offrampgold.com/admin`;
    digestSent = await sendEmail({
      to: ownerInbox(),
      subject: `Offramp daily: ${fresh.length} new, ${unanswered.length} waiting`,
      text,
    });
  }

  // Price alerts
  let alertsSent = 0;
  const { spot } = await getSpot();
  if (spot > 0 && isResendConfigured()) {
    const alerts = await selectRows("leads", `select=id,email,zip,persona_hints&persona_hints->>intake=eq.price-alert&limit=1000`);
    for (const a of (alerts.data ?? []) as Lead[]) {
      const h = a.persona_hints ?? {};
      if (h.spam || h.alert_fired_at || typeof h.target !== "number" || spot < h.target) continue;
      const ok = await sendEmail({
        to: [a.email],
        subject: `Gold just reached $${Math.round(spot).toLocaleString()} an ounce`,
        text:
          `You asked us to tell you when gold reached $${h.target.toLocaleString()} an ounce. It's $${Math.round(spot).toLocaleString()} today.\n\n` +
          `See what the gold in your pieces is worth now: https://offrampgold.com/ask\n` +
          `Or send a note or photo to a person: https://offrampgold.com/appraise\n\n` +
          `This was a one-time alert. Reply to set a new one.\nOfframp, Austin, Texas · (512) 983-5997`,
        replyTo: ownerInbox()[0],
      });
      if (ok) {
        alertsSent++;
        await updateRows("leads", `id=eq.${a.id}`, {
          persona_hints: { ...h, alert_fired_at: new Date().toISOString(), status: "alert-sent" },
        });
      }
    }
  }

  // Gold Ledger value updates (5% moves, monthly summaries). Run from this
  // job instead of a third scheduled entry, so the project stays within any
  // plan limit on scheduled jobs. It only reports counts unless sending is
  // switched on (see src/lib/ledger-updates.ts).
  let ledgerUpdates: unknown = null;
  try {
    ledgerUpdates = await runValueUpdates();
  } catch (e) {
    console.error("daily: ledger value updates failed:", e);
    ledgerUpdates = { error: "failed" };
  }

  return NextResponse.json({ fresh: fresh.length, unanswered: unanswered.length, digestSent, alertsSent, spot, ledgerUpdates });
}
