import { NextResponse } from "next/server";
import { getAuthUser, isSupabaseConfigured, selectRows, signObjectUrl, updateRows } from "@/lib/supabase";
import { uuid } from "@/lib/intake";

// Owner inbox API. Access = a verified Supabase session whose email is in
// ADMIN_EMAILS (default michael@offrampgold.com). Never trusts client ids.

export const dynamic = "force-dynamic";

const ADMINS = (process.env.ADMIN_EMAILS ?? "michael@offrampgold.com")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const STATUSES = ["new", "replied", "kit-sent", "won", "lost", "closed", "spam"] as const;
type Hints = Record<string, unknown> & { photos?: unknown; received_at?: string; spam?: string | null; status?: string; intake?: string };
type LeadRow = {
  id: string;
  email: string;
  zip: string | null;
  source_property: string;
  consent_at: string | null;
  persona_hints: Hints | null;
};

// Lead data must never sit in a browser or proxy cache.
const PRIVATE = { headers: { "Cache-Control": "private, no-store" } };

async function admin(request: Request) {
  const u = await getAuthUser(request);
  return u && u.emailConfirmedAt && ADMINS.includes(u.email) ? u : null;
}

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  if (!(await admin(request))) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const includeSpam = new URL(request.url).searchParams.get("spam") === "1";
  const res = await selectRows("leads", "select=id,email,zip,source_property,consent_at,persona_hints&limit=500");
  if (!res.ok || !res.data) return NextResponse.json({ error: "Could not load leads" }, { status: 500 });

  const rows = (res.data as unknown as LeadRow[])
    .map((r) => {
      const h = r.persona_hints ?? {};
      return { ...r, h, at: h.received_at ?? r.consent_at ?? null };
    })
    .filter((r) => includeSpam || (!r.h.spam && r.h.status !== "spam"))
    .sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")));

  // Saved-estimate pieces, grouped by lead.
  const ids = rows.map((r) => r.id);
  const items = ids.length
    ? await selectRows("lead_items", `select=lead_id,kind,karat,est_grams,provisional_low,provisional_high,photo_url&lead_id=in.(${ids.join(",")})`)
    : { data: [] };
  const byLead = new Map<string, Record<string, unknown>[]>();
  for (const it of items.data ?? []) {
    const k = String(it.lead_id);
    byLead.set(k, [...(byLead.get(k) ?? []), it]);
  }

  const out = await Promise.all(
    rows.map(async (r) => {
      const photoPaths = [
        ...(Array.isArray(r.h.photos) ? (r.h.photos as string[]) : []),
        ...(byLead.get(String(r.id)) ?? []).map((i) => i.photo_url).filter((p): p is string => typeof p === "string"),
      ];
      const photos = (await Promise.all(photoPaths.slice(0, 6).map((p) => signObjectUrl("ask-photos", p, 3600)))).filter(Boolean);
      return {
        id: r.id,
        email: r.email,
        zip: r.zip,
        at: r.at,
        intake: r.h.intake ?? "ask-lead",
        status: r.h.status ?? "new",
        spam: r.h.spam ?? null,
        details: Object.fromEntries(
          Object.entries(r.h).filter(([k]) => !["intake", "status", "spam", "received_at", "photos"].includes(k))
        ),
        pieces: (byLead.get(String(r.id)) ?? []).map((i) => ({
          kind: i.kind,
          karat: i.karat,
          grams: i.est_grams,
          low: i.provisional_low,
          high: i.provisional_high,
        })),
        photos,
      };
    })
  );
  return NextResponse.json({ leads: out }, PRIVATE);
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  if (!(await admin(request))) return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  const body = ((await request.json().catch(() => null)) ?? {}) as { id?: unknown; status?: unknown };
  const id = uuid(body.id);
  const status = STATUSES.find((s) => s === body.status);
  if (!id || !status) return NextResponse.json({ error: "id and a valid status required" }, { status: 400 });

  const cur = await selectRows("leads", `id=eq.${id}&select=persona_hints&limit=1`);
  const h = ((cur.data?.[0]?.persona_hints ?? {}) as Hints) || {};
  const upd = await updateRows("leads", `id=eq.${id}`, {
    persona_hints: { ...h, status, status_at: new Date().toISOString(), ...(status === "spam" ? { spam: h.spam ?? "manual" } : {}) },
  });
  return upd.ok
    ? NextResponse.json({ success: true }, PRIVATE)
    : NextResponse.json({ error: "Update failed" }, { status: 500, ...PRIVATE });
}
