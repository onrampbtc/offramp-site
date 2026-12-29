import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { runValueUpdates } from "@/lib/ledger-updates";

// GET /api/ledger/updates: the daily value-update step (vercel.json cron,
// 12:45 UTC, after the gold price snapshot at 11:00). Selects who is due a
// 5%-move alert or a monthly summary. It sends only when RESEND_API_KEY is
// set AND LEDGER_UPDATES_SEND=1; otherwise it reports counts and changes
// nothing. Secured by CRON_SECRET, like /api/cron/daily. The response holds
// counts only, never an address.

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) return NextResponse.json({ skipped: "supabase" });
  return NextResponse.json(await runValueUpdates());
}
