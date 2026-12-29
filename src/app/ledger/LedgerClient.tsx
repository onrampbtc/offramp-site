"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { LedgerHome, type Actions, type LedgerData } from "./LedgerHome";
import { SignIn } from "./SignIn";
import { KARAT_LABEL, day, pct, usd } from "./format";

/*
  The Gold Ledger, client surface.

  Signed out: what the ledger does, today's price per gram by karat, and
  the sign-in door (SignIn.tsx). This is also what crawlers and first-time
  visitors get in the served HTML.
  Signed in: attach the save the person came from (and only that one), then
  show the ledger home (LedgerHome.tsx).
*/

export interface PriceTable {
  asOf: string;
  spot: number;
  rows: { karat: string; purity: number; perGram: number }[];
}

/** Where the panel and /ask leave the id of a save this browser made. */
const SESSION_KEY = "offramp-ledger-session";

type Phase = "checking" | "signed-out" | "loading" | "ready" | "error";

const NOTICES: Record<string, string> = {
  off: "Value update emails are off. You can turn them back on under Value updates.",
  link: "That unsubscribe link didn't work. Sign in and use the switches under Value updates.",
};

export function LedgerClient({ table }: { table: PriceTable | null }) {
  const supabase = supabaseBrowser();
  const [phase, setPhase] = useState<Phase>(supabase ? "checking" : "signed-out");
  const [data, setData] = useState<LedgerData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const claimedRef = useRef(false);
  const openingRef = useRef(false);
  const viewedRef = useRef(false);
  const openRef = useRef<() => Promise<void>>(async () => {});

  // Session bootstrap. Also catches sign-in tokens in the URL. The ledger is
  // opened on a fresh task: Supabase's auth callback must not call back
  // into the client while it holds the session lock.
  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "INITIAL_SESSION") {
        // A note carried back from the unsubscribe link.
        const flag = new URL(window.location.href).searchParams.get("updates");
        if (flag && NOTICES[flag]) setNotice(NOTICES[flag]);
      }
      if (s) setTimeout(() => void openRef.current(), 0);
      else if (event === "INITIAL_SESSION" || event === "SIGNED_OUT") setPhase("signed-out");
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  /** Call a ledger route as the signed-in person. Returns an error message or null. */
  const call = useCallback(
    async (path: string, method: string, body?: unknown): Promise<{ error: string | null; json: unknown }> => {
      const token = (await supabase?.auth.getSession())?.data.session?.access_token;
      if (!token) return { error: "Your sign-in has expired. Reload the page and sign in again.", json: null };
      try {
        const res = await fetch(path, {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) return { error: json?.error ?? "That didn't save. Try again.", json };
        return { error: null, json };
      } catch {
        return { error: "No connection. Try again.", json: null };
      }
    },
    [supabase]
  );

  const refresh = useCallback(
    async (quiet: boolean): Promise<string | null> => {
      const r = await call(`/api/ledger/items${quiet ? "?quiet=1" : ""}`, "GET");
      if (r.error) return r.error;
      setData(r.json as LedgerData);
      return null;
    },
    [call]
  );

  const open = useCallback(async () => {
    if (openingRef.current) return;
    openingRef.current = true;
    setPhase((p) => (p === "ready" ? p : "loading"));
    // Once per visit: attach the save this person came from, but only when
    // this browser made it. The panel and /ask leave the session id in
    // localStorage when they save; a session id that only arrived in the URL
    // (a link from someone else) is not sent, and that record waits under
    // "also found under this email" for an explicit Add.
    if (!claimedRef.current) {
      claimedRef.current = true;
      const url = new URL(window.location.href);
      const inUrl = url.searchParams.get("session");
      let mine: string | null = null;
      try {
        mine = localStorage.getItem(SESSION_KEY);
      } catch {
        /* private mode */
      }
      const sessionId = inUrl && mine && inUrl === mine ? inUrl : null;
      const claimed = await call("/api/ledger/claim", "POST", sessionId ? { sessionId } : {});
      if (sessionId && !claimed.error) {
        try {
          localStorage.removeItem(SESSION_KEY);
        } catch {
          /* private mode */
        }
      }
      if (inUrl) {
        url.searchParams.delete("session");
        window.history.replaceState(null, "", url.pathname + url.search);
      }
    }
    // Later calls (a token refresh, the tab coming back) reload quietly and
    // never knock a ledger that is already showing into the error state.
    const first = !viewedRef.current;
    const err = await refresh(!first);
    if (!err) viewedRef.current = true;
    setPhase((p) => (!err ? "ready" : p === "ready" ? p : "error"));
    openingRef.current = false;
  }, [call, refresh]);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const then = useCallback(
    async (r: { error: string | null }) => r.error ?? (await refresh(true)),
    [refresh]
  );

  const actions: Actions = {
    add: async (f) => then(await call("/api/ledger/items", "POST", f)),
    edit: async (id, f) => then(await call("/api/ledger/items", "PATCH", { id, ...f })),
    remove: async (id) => then(await call(`/api/ledger/items?id=${encodeURIComponent(id)}`, "DELETE")),
    prefs: async (f) => then(await call("/api/ledger/prefs", "POST", f)),
    found: async (f) => then(await call("/api/ledger/claim", "POST", f)),
    signOut: () => {
      void supabase?.auth.signOut();
      claimedRef.current = false;
      viewedRef.current = false;
      setData(null);
    },
  };

  if (phase === "ready" && data) return <LedgerHome data={data} actions={actions} notice={notice} />;

  if (phase === "loading" || phase === "error") {
    return (
      <>
        <header className="lg-band">
          <div className="lg-wrap">
            <p className="lg-k">The Gold Ledger</p>
            <h1 className="lg-h1">Your gold today</h1>
          </div>
        </header>
        <div className="lg-wrap lg-quiet" role="status">
          {phase === "loading" ? (
            "Gathering your pieces"
          ) : (
            <>
              <p className="lg-p">Your ledger didn&apos;t open just now.</p>
              <button className="lg-go alt" type="button" onClick={() => void open()}>
                Try again
              </button>
            </>
          )}
        </div>
      </>
    );
  }

  /* Signed out (and the first paint, while the session is checked). */
  return (
    <>
      <header className="lg-band">
        <div className="lg-wrap">
          <p className="lg-k">The Gold Ledger</p>
          <h1 className="lg-h1">See what the gold in your jewelry is worth today.</h1>
          <p className="lg-lead">
            List each piece by karat and weight. The ledger shows today&apos;s price per gram, the gold content of
            each piece, and how it has moved since you saved it. Free to use, with no offer attached.
          </p>
        </div>
      </header>

      <div className="lg-wrap lg-body">
        {notice && <p className="lg-note" style={{ margin: "0 0 12px" }} role="status">{notice}</p>}
        <SignIn supabase={supabase} />

        {table && (
          <section className="lg-card" aria-label="Today's price per gram by karat">
            <p className="lg-k">Today&apos;s price per gram</p>
            <h2 className="lg-h2">Gold content, by karat</h2>
            <table className="lg-table">
              <thead>
                <tr>
                  <th scope="col">Karat</th>
                  <th scope="col">Share that is gold</th>
                  <th scope="col">Per gram today</th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r) => (
                  <tr key={r.karat}>
                    <td>{KARAT_LABEL[r.karat]}</td>
                    <td>{pct(r.purity)}</td>
                    <td>{usd(r.perGram)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="lg-cap">
              From a gold price of {usd(table.spot)} per troy ounce, recorded {day(table.asOf, true)}. This is gold
              content only. A buyer pays a share of melt.
            </p>
          </section>
        )}

        <div className="lg-three">
          {[
            {
              title: "Grams and karat",
              body: "Each piece keeps a name you choose, its karat and its weight, the way you entered them.",
            },
            {
              title: "Today's price, not a guess",
              body: "Values use the day's gold price. A piece with no weight shows a per-gram figure until you add one.",
            },
            {
              title: "Change since you saved it",
              body: "Every piece remembers the gold price on the day it was saved, so the difference is on the page.",
            },
          ].map((f) => (
            <div className="lg-card" key={f.title}>
              <h3 className="lg-name">{f.title}</h3>
              <p className="lg-spec" style={{ fontSize: 14, color: "var(--ink2)" }}>
                {f.body}
              </p>
            </div>
          ))}
        </div>

        <p className="lg-s">
          Don&apos;t know the karat or weight yet? <Link href="/ask">Start with a photo</Link>. No account needed.
        </p>
        <div className="lg-foot">
          <span>Offramp · The Gold Ledger</span>
          <span>Austin, Texas</span>
        </div>
      </div>
    </>
  );
}
