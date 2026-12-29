import { NextResponse } from "next/server";
import { getAuthUser, insertRow, isSupabaseConfigured, selectRows } from "@/lib/supabase";
import {
  CLAIM_ERRORS,
  alsoFound,
  claimLead,
  claimSession,
  dismissLeads,
  ensureLedgerRow,
  isUuid,
  type ClaimResult,
} from "@/lib/ledger";

// POST /api/ledger/claim: attach saved pieces to the signed-in person.
//
// What gets attached, and nothing else:
//   sessionId  the one record saved in a panel or /ask session, and only if
//              it was saved under the email the person has just verified.
//              The ledger page sends this only when the same browser made
//              the save (LedgerClient checks its own storage); a session id
//              that merely arrived in a link is not sent.
//   add        records the person picks from "also found under this email"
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
// in the database. A claim that fails or would pass the piece limit comes
// back as an error the page shows; it is never reported as "0 pieces".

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
  const seen: { problem: "full" | "failed" | null } = { problem: null };
  const take = (r: ClaimResult) => {
    if (r.ok) {
      leads++;
      items += r.items;
      anchor = anchor ?? r.leadId;
    } else if (r.why !== "not-found") {
      seen.problem = seen.problem ?? r.why;
    }
  };

  if (isUuid(body.sessionId)) take(await claimSession(user, body.sessionId));
  for (const leadId of ids(body.add)) take(await claimLead(user, leadId));

  const ignore = ids(body.ignore);
  const ignored = ignore.length > 0 ? await dismissLeads(user, ignore) : null;

  if (items > 0) {
    await insertRow("ask_events", {
      lead_id: anchor,
      type: "pieces_claimed",
      meta: { user_id: user.id, leads, items },
    });
  }

  const result = {
    claimedLeads: leads,
    claimedItems: items,
    alsoFound: await alsoFound(user, ignored ?? ensured.row),
  };
  if (seen.problem) {
    return NextResponse.json(
      { ...result, error: CLAIM_ERRORS[seen.problem] },
      { status: seen.problem === "full" ? 409 : 500 }
    );
  }
  if (ignore.length > 0 && !ignored) {
    return NextResponse.json({ ...result, error: "That didn't save. Try again." }, { status: 500 });
  }
  return NextResponse.json({ success: true, ...result });
}
