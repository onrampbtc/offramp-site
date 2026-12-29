import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { getLedgerRowById, ledgerRowsOf, patchUpdates } from "@/lib/ledger";
import { unsubTokenValid } from "@/lib/ledger-updates";

// /api/ledger/unsubscribe?l=<ledger row id>&t=<signature>
// The one-click unsubscribe in every value-update email. No sign-in: the
// link carries a signature of the row id. Turns both options off.
//   GET   a click on the link in the email, then on to /ledger with a note
//   POST  the mail app's own unsubscribe button (RFC 8058 one-click)
// Turning updates back on is the switch in the ledger.

export const dynamic = "force-dynamic";

async function unsubscribe(request: Request): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const q = new URL(request.url).searchParams;
  const id = q.get("l") ?? "";
  if (!unsubTokenValid(id, q.get("t"))) return false;
  const row = await getLedgerRowById(id);
  if (!row) return false;
  // Every ledger row this person has, not just the one the link names: a
  // duplicate row must not keep sending after they have said stop.
  const rows = await ledgerRowsOf(row.userId);
  const off = { move5: false, monthly: false, unsubscribed_at: new Date().toISOString() };
  const done = await Promise.all((rows.length ? rows : [row]).map((r) => patchUpdates(r.id, off)));
  return done.every(Boolean);
}

export async function GET(request: Request) {
  const ok = await unsubscribe(request);
  return NextResponse.redirect(new URL(`/ledger?updates=${ok ? "off" : "link"}`, request.url), 303);
}

export async function POST(request: Request) {
  const ok = await unsubscribe(request);
  return ok ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Invalid link" }, { status: 400 });
}
