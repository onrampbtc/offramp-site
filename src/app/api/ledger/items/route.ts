import { NextResponse } from "next/server";
import { getAuthUser, insertRow, isSupabaseConfigured, type AuthUser } from "@/lib/supabase";
import { makeLimiter } from "@/lib/intake";
import { addPiece, loadLedger, removePiece, updatePiece } from "@/lib/ledger";
import { updatesLive } from "@/lib/ledger-updates";

// /api/ledger/items: the signed-in person's pieces.
//   GET     the whole ledger home in one read: each piece with its karat,
//           grams, today's price per gram, gold content and change since
//           saved; the total; the value-over-time series; records found
//           under the same email; the update preference.
//   POST    add a piece by karat and (optionally) grams
//   PATCH   rename a piece, or set its karat or weight
//   DELETE  remove a piece (?id=)
// Identity comes only from the validated session token. Every figure is
// computed in src/lib/ledger.ts from src/lib/ask.ts.

export const dynamic = "force-dynamic";

const writes = makeLimiter(60);

async function signedIn(request: Request): Promise<AuthUser | NextResponse> {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.emailConfirmedAt) return NextResponse.json({ error: "Email not verified" }, { status: 403 });
  return user;
}

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = (await request.json()) as unknown;
    return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;

  const home = await loadLedger(user);
  if (!home) return NextResponse.json({ error: "Could not load your ledger" }, { status: 500 });

  // One ledger_viewed per visit: refreshes after an edit pass ?quiet=1.
  if (new URL(request.url).searchParams.get("quiet") !== "1") {
    await insertRow("ask_events", {
      lead_id: null,
      type: "ledger_viewed",
      meta: { user_id: user.id, items: home.pieces.length },
    });
  }

  return NextResponse.json({ ...home, updatesLive: updatesLive() });
}

export async function POST(request: Request) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;
  if (writes(user.id)) return NextResponse.json({ error: "Too many changes. Try again in a minute." }, { status: 429 });
  const b = await body(request);
  if (!b) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const res = await addPiece(user, { name: b.name, karat: b.karat, grams: b.grams });
  if ("error" in res) return NextResponse.json(res, { status: 400 });
  return NextResponse.json({ success: true, id: res.id });
}

export async function PATCH(request: Request) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;
  if (writes(user.id)) return NextResponse.json({ error: "Too many changes. Try again in a minute." }, { status: 429 });
  const b = await body(request);
  if (!b || typeof b.id !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const res = await updatePiece(user, b.id, { name: b.name, karat: b.karat, grams: b.grams });
  if ("error" in res) return NextResponse.json(res, { status: 400 });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const user = await signedIn(request);
  if (user instanceof NextResponse) return user;
  if (writes(user.id)) return NextResponse.json({ error: "Too many changes. Try again in a minute." }, { status: 429 });
  const id = new URL(request.url).searchParams.get("id") ?? "";

  const res = await removePiece(user, id);
  if ("error" in res) return NextResponse.json(res, { status: 400 });
  return NextResponse.json({ success: true });
}
