import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cronAuthorized } from "@/lib/intake";
import { runValueUpdates } from "@/lib/ledger-updates";

// GET /api/ledger/updates: the value-update step, callable by hand with the
// cron secret. The daily run itself is made from /api/cron/daily, not from a
// schedule entry of its own. Original note: (vercel.json cron,
// 12:45 UTC, after the gold price snapshot at 11:00). Selects who is due a
// 5%-move alert or a monthly summary. It sends only when RESEND_API_KEY and
// CRON_SECRET are set AND LEDGER_UPDATES_SEND=1; otherwise it reports counts.
// Without CRON_SECRET anyone who copies the cron user agent can start a run,
// so a run without it never sends. Guarded by cronAuthorized(), like
// /api/cron/daily. The response holds counts only, never an address.

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!cronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) return NextResponse.json({ skipped: "supabase" });
  return NextResponse.json(await runValueUpdates());
}
