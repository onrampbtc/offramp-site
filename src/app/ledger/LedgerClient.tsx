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

/** Made-up pieces for the signed-out page, always labelled as an example. */
const SAMPLE = [
  { name: "Wedding band", spec: "14K, 4.1 g", karat: "14k", grams: 4.1 },
  { name: "Charm bracelet", spec: "10K, 22.6 g", karat: "10k", grams: 22.6 },
  { name: "Curb chain", spec: "18K, 31.4 g", karat: "18k", grams: 31.4 },
];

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
  const sample = SAMPLE.map((p) => ({
    ...p,
    value: (table?.rows.find((r) => r.karat === p.karat)?.perGram ?? 0) * p.grams,
  }));
  return (
    <>
      <div className="lg-door">
        <div>
          <p className="lg-k">Gold Ledger</p>
          <h1 className="lg-h1">Every piece, in one place.</h1>
          <p className="lg-lead">
            List what you own by karat and weight. The ledger keeps the record, shows the gold in each piece at the
            day&apos;s price, and shows how it has moved since you added it. It&apos;s free, and nothing in it is for
            sale until you say so.
          </p>
          {notice && <p className="lg-note" role="status">{notice}</p>}
        </div>
        <SignIn supabase={supabase} />
      </div>

      {table && (
        <section className="lg-sample" aria-label="A sample ledger">
          <div className="lg-sample-in">
            <div>
              <h2 className="lg-h2">What a ledger looks like</h2>
              <p>
                Three example pieces at the gold price recorded {day(table.asOf, true)}, {usd(table.spot)} per troy
                ounce. Figures are gold content before fees. A buyer pays a share of it.
              </p>
            </div>
            <div>
              <p className="lg-k">
                <span>Sample collection</span>
                <span>Example only</span>
              </p>
              <p className="lg-n">{usd(sample.reduce((n, p) => n + p.value, 0))}</p>
              <ul className="lg-rows">
                {sample.map((p) => (
                  <li key={p.name}>
                    <span>
                      {p.name}
                      <small>{p.spec}</small>
                    </span>
                    <b>{usd(p.value)}</b>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <div className="lg-more">
        <section aria-label="What it keeps">
          <h2 className="lg-h2" style={{ marginBottom: 20 }}>What it keeps</h2>
          <dl>
            {[
              ["The piece", "A name you choose, its karat and its weight, the way you entered them."],
              ["Its value today", "The gold content at the day's price. With no weight yet, it shows a value per gram."],
              ["The change", "The gold price on the day you added it, so the difference is on the page."],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="lg-s">
            Don&apos;t know the karat or weight yet? <Link href="/ask">Start with an estimate</Link>. No account needed.
          </p>
        </section>
        {table && (
          <section aria-label="Price per gram by karat">
            <h2 className="lg-h2" style={{ marginBottom: 20 }}>Gold content per gram</h2>
            <table className="lg-table">
              <thead>
                <tr>
                  <th scope="col">Karat</th>
                  <th scope="col">Share that is gold</th>
                  <th scope="col">Per gram</th>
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
              From a gold price of {usd(table.spot)} per troy ounce, recorded {day(table.asOf, true)}.
            </p>
          </section>
        )}
      </div>
    </>
  );
}
