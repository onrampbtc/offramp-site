"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";

/*
  Owner inbox: every kit request, photo/note inquiry, saved estimate,
  price alert and signup in one list, newest first, with photos and a
  status you can set. Access is checked server-side against ADMIN_EMAILS.
*/

type Lead = {
  id: string;
  email: string;
  zip: string | null;
  at: string | null;
  intake: string;
  status: string;
  spam: string | null;
  details: Record<string, unknown>;
  pieces: { kind: string; karat: string; grams: number | null; low: number | null; high: number | null }[];
  photos: string[];
};

const LABEL: Record<string, string> = {
  "kit-request": "Kit request",
  inquiry: "Note / photos",
  "ask-lead": "Saved estimate",
  "price-alert": "Price alert",
  newsletter: "Newsletter",
  "ledger-waitlist": "Ledger waitlist",
};
const STATUSES = ["new", "replied", "kit-sent", "won", "lost", "closed", "spam"];
const FILTERS = ["active", "all", ...Object.keys(LABEL)];

export function AdminInbox() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(Boolean(supabase));
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("active");
  const [showSpam, setShowSpam] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setChecking(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, [supabase]);

  const load = useCallback(async () => {
    if (!session) return;
    const res = await fetch(`/api/admin/inbox${showSpam ? "?spam=1" : ""}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (res.status === 403) return setErr("This account isn't on the admin list.");
    if (!res.ok) return setErr("Couldn't load the inbox.");
    setErr("");
    setLeads(((await res.json()) as { leads: Lead[] }).leads);
  }, [session, showSpam]);

  useEffect(() => {
    // load() only sets state after its fetch resolves; the rule can't see through the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    if (!session) return;
    setLeads((ls) => ls?.map((l) => (l.id === id ? { ...l, status } : l)) ?? null);
    await fetch("/api/admin/inbox", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
  }

  async function sendLink() {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/admin`, shouldCreateUser: false },
    });
    if (error) setErr(error.message);
    else setSent(true);
  }

  const shown = (leads ?? []).filter((l) =>
    filter === "all" ? true : filter === "active" ? !["closed", "lost", "spam"].includes(l.status) && l.intake !== "newsletter" : l.intake === filter
  );
  const counts = (leads ?? []).reduce<Record<string, number>>((a, l) => ((a[l.status] = (a[l.status] ?? 0) + 1), a), {});

  const wrap = "mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8";
  if (checking) return <div className={wrap}><p className="font-body text-ink-2">Checking sign-in…</p></div>;
  if (!session)
    return (
      <div className={wrap}>
        <h1 className="font-display text-3xl font-semibold text-ink">Inbox sign-in</h1>
        {sent ? (
          <p className="mt-4 font-body text-ink-2">Check your email for the sign-in link.</p>
        ) : (
          <div className="mt-6 flex max-w-md gap-3">
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="michael@offrampgold.com"
              className="w-full rounded-lg border border-line-2 bg-paper px-4 py-3 font-body text-base text-ink"
            />
            <button onClick={sendLink} className="rounded-full bg-ink px-6 py-3 font-body text-sm font-semibold text-paper">
              Send link
            </button>
          </div>
        )}
        {err && <p className="mt-3 font-body text-sm text-coral">{err}</p>}
      </div>
    );

  return (
    <div className={wrap}>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold text-ink">Inbox</h1>
        <p className="font-mono text-sm text-ink-2">
          {Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(" · ")}
        </p>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 font-body text-sm ${filter === f ? "border-ink bg-ink text-paper" : "border-line-2 text-ink-2"}`}
          >
            {LABEL[f] ?? f}
          </button>
        ))}
        <label className="ml-2 flex items-center gap-2 font-body text-sm text-ink-2">
          <input type="checkbox" checked={showSpam} onChange={(e) => setShowSpam(e.target.checked)} /> show spam
        </label>
        <button onClick={() => void load()} className="ml-auto font-body text-sm text-gold-400 underline underline-offset-4">Refresh</button>
      </div>
      {err && <p className="mt-4 font-body text-sm text-coral">{err}</p>}
      <div className="mt-6 space-y-3">
        {leads === null && !err && <p className="font-body text-ink-2">Loading…</p>}
        {shown.map((l) => (
          <article key={l.id} className={`rounded-xl border p-5 ${l.status === "new" ? "border-ink bg-raise" : "border-line"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <span className="label-maison text-gold-400">{LABEL[l.intake] ?? l.intake}</span>
                {l.spam && <span className="ml-2 font-mono text-xs text-coral">spam: {l.spam}</span>}
                <h2 className="mt-1 font-body text-base font-semibold text-ink">
                  <a href={`mailto:${l.email}`} className="underline decoration-line-2 underline-offset-4">{l.email}</a>
                  {l.zip ? <span className="ml-2 font-mono text-sm font-normal text-ink-3">{l.zip}</span> : null}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-ink-3">{l.at ? new Date(l.at).toLocaleString() : "no date"}</span>
                <select
                  aria-label="Status"
                  value={l.status}
                  onChange={(e) => void setStatus(l.id, e.target.value)}
                  className="rounded-lg border border-line-2 bg-paper px-2 py-1.5 font-body text-sm text-ink"
                >
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 font-body text-sm sm:grid-cols-2">
              {Object.entries(l.details)
                .filter(([, v]) => v !== null && v !== "" && !(Array.isArray(v) && v.length === 0))
                .map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <dt className="shrink-0 text-ink-3">{k}</dt>
                    <dd className="whitespace-pre-wrap break-words text-ink">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
                  </div>
                ))}
            </dl>
            {l.pieces.length > 0 && (
              <p className="mt-3 font-mono text-sm text-ink-2">
                {l.pieces.map((p) => `${p.karat} ${p.kind}${p.grams ? ` ${p.grams}g` : ""}${p.low ? ` $${Math.round(p.low)}–${Math.round(p.high ?? p.low)}` : ""}`).join(" · ")}
              </p>
            )}
            {l.photos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {l.photos.map((u, i) => (
                  <a key={i} href={u} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt={`Photo ${i + 1}`} className="h-24 w-24 rounded-lg border border-line object-cover" />
                  </a>
                ))}
              </div>
            )}
          </article>
        ))}
        {leads && shown.length === 0 && <p className="font-body text-ink-2">Nothing here.</p>}
      </div>
    </div>
  );
}
