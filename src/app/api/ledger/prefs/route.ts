import { NextResponse } from "next/server";
import { getAuthUser, isSupabaseConfigured } from "@/lib/supabase";
import { setUpdates } from "@/lib/ledger";
import { updatesLive } from "@/lib/ledger-updates";

// POST /api/ledger/prefs: the value-update preference.
//   { move5: boolean }    "Email me when my gold's value moves 5% or more"
//   { monthly: boolean }  the monthly summary
// Stored on the person's ledger row (leads.persona_hints.updates). Turning
// the 5% switch on records today's gold price as the baseline the next move
// is measured from. Storing the choice sends nothing: see ledger-updates.ts.

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.emailConfirmedAt) return NextResponse.json({ error: "Email not verified" }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (typeof body?.move5 !== "boolean" && typeof body?.monthly !== "boolean") {
    return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  }

  const updates = await setUpdates(user, { move5: body.move5, monthly: body.monthly });
  if (!updates) return NextResponse.json({ error: "Could not save your choice" }, { status: 500 });
  return NextResponse.json({
    success: true,
    updates: { move5: updates.move5, monthly: updates.monthly },
    updatesLive: updatesLive(),
  });
}
