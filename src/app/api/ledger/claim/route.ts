import { NextResponse } from "next/server";
import { getAuthUser, insertRow, isSupabaseConfigured, selectRows } from "@/lib/supabase";
import { alsoFound, claimLead, claimSession, dismissLeads, ensureLedgerRow, isUuid } from "@/lib/ledger";

// POST /api/ledger/claim: attach saved pieces to the signed-in person.
//
// What gets attached, and nothing else:
//   sessionId  the one record saved in the panel or /ask session the person
//              came from (the id rides in their sign-in link), and only if
//              it was saved under the email they have just verified
//   add        records they pick from "also found under this email"
// What is only listed:
//   every other unclaimed record with pieces under that email comes back in
//   alsoFound, for the person to add or ignore (ignore: [leadId] hides it).
//
// Before Dec 2026 this route attached every unclaimed record that matched
// the email, so pieces saved by anyone under someone's address landed in
// that person's ledger on their next sign-in.
//
// Identity is the validated session token only. A session id or lead id
// from the client is a pointer, never proof: the email match is re-checked
// in the database write.

export const dynamic = "force-dynamic";

const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isUuid).slice(0, 20) : []);

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!user.emailConfirmedAt) return NextResponse.json({ error: "Email not verified" }, { status: 403 });

  let body: Record<string, unknown> = {};
  try {
    const b = (await request.json()) as unknown;
    if (b && typeof b === "object" && !Array.isArray(b)) body = b as Record<string, unknown>;
  } catch {
    /* an empty body is a plain "open my ledger" */
  }

  // First visit creates the person's ledger row (names, preferences).
  const before = await selectRows("leads", `user_id=eq.${user.id}&select=id&limit=1`);
  const hadAny = (before.data?.length ?? 0) > 0;
  const ensured = await ensureLedgerRow(user);
  if (!ensured) return NextResponse.json({ error: "Could not open your ledger" }, { status: 500 });
  if (ensured.created && !hadAny) {
    await insertRow("ask_events", { lead_id: ensured.row.id, type: "ledger_created", meta: { user_id: user.id } });
  }

  let leads = 0;
  let items = 0;
  let anchor: string | null = null;

  if (isUuid(body.sessionId)) {
    const fromSession = await claimSession(user, body.sessionId);
    if (fromSession) {
      leads++;
      items += fromSession.items;
      anchor = fromSession.leadId;
    }
  }
  for (const leadId of ids(body.add)) {
    const n = await claimLead(user, leadId);
    if (n !== null) {
      leads++;
      items += n;
      anchor = anchor ?? leadId;
    }
  }
  const ignore = ids(body.ignore);
  if (ignore.length > 0) await dismissLeads(user, ignore);

  if (items > 0) {
    await insertRow("ask_events", {
      lead_id: anchor,
      type: "pieces_claimed",
      meta: { user_id: user.id, leads, items },
    });
  }

  // Re-read the row so a fresh "ignore" is reflected in the list.
  const row = ignore.length > 0 ? (await ensureLedgerRow(user))?.row ?? ensured.row : ensured.row;
  return NextResponse.json({
    success: true,
    claimedLeads: leads,
    claimedItems: items,
    alsoFound: await alsoFound(user, row),
  });
}
