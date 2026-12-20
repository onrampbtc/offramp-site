"use client";

import { useState } from "react";

/*
  Two tools for the seller deciding "now or later":
  1. What-if-I-wait: applies the World Gold Council's Gold Outlook 2027
     scenario ranges (published 10 Dec 2026) to the visitor's own number.
     These are WGC's hypothetical macro scenarios, not our forecast.
  2. Price alert: email me once gold reaches my number.
*/

const SCENARIOS = [
  { key: "bear", label: "Bear case", note: "Higher rates, stronger dollar", lo: -0.15, hi: -0.1 },
  { key: "base", label: "Base case", note: "Conditions roughly hold", lo: -0.05, hi: 0.05 },
  { key: "bull", label: "Bull case", note: "Economic weakness, lower yields", lo: 0.1, hi: 0.2 },
] as const;

const usd = (n: number) => `$${Math.round(n).toLocaleString()}`;

export function TimingTools({ spot }: { spot: number }) {
  const [value, setValue] = useState("2000");
  const v = Math.max(0, Number(value.replace(/[^\d.]/g, "")) || 0);

  const [email, setEmail] = useState("");
  const [target, setTarget] = useState(String(spot ? Math.round((spot * 1.1) / 50) * 50 : 4000));
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErr("");
    try {
      const res = await fetch("/api/price-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, target: Number(target), company }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(d.error || "Something went wrong.");
      setStatus("sent");
    } catch (x) {
      setStatus("error");
      setErr(x instanceof Error ? x.message : "Something went wrong.");
    }
  }

  const field =
    "w-full rounded-lg border border-line-2 bg-paper px-4 py-3 font-mono text-base text-ink focus:border-ink focus:outline-none";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-line bg-raise p-6 sm:p-8" aria-labelledby="wait-h">
        <h2 id="wait-h" className="font-display text-2xl font-semibold text-ink">What if you wait a year?</h2>
        <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">
          Enter what your gold would pay today. We apply the World Gold Council&apos;s three 2027 scenarios to it.
        </p>
        <label className="mt-5 block">
          <span className="mb-1.5 block font-body text-sm text-ink-2">Your gold is worth today</span>
          <input id="wait-value" inputMode="decimal" className={field} value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <div className="mt-6 space-y-4">
          {SCENARIOS.map((s) => (
            <div key={s.key} className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
              <div>
                <p className="font-body text-sm font-semibold text-ink">{s.label}</p>
                <p className="font-body text-xs text-ink-3">{s.note}</p>
              </div>
              <p className="font-mono text-base text-ink">
                {usd(v * (1 + s.lo))} to {usd(v * (1 + s.hi))}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 font-body text-xs leading-relaxed text-ink-3">
          Source: World Gold Council, Gold Outlook 2027 (10 Dec 2026). Hypothetical scenarios, not a forecast and not advice.
          Your payout also depends on purity and the final assay.
        </p>
      </section>

      <section className="rounded-xl border border-line bg-raise p-6 sm:p-8" aria-labelledby="alert-h">
        <h2 id="alert-h" className="font-display text-2xl font-semibold text-ink">Tell me when gold hits my number</h2>
        <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">
          {spot ? <>Gold is <span className="font-mono text-ink">{usd(spot)}</span> an ounce now. </> : null}
          Pick a price and we&apos;ll email you once, when it gets there. No spam, unsubscribe anytime.
        </p>
        {status === "sent" ? (
          <p className="mt-6 font-body text-base text-ink">
            Done. We&apos;ll email you when gold reaches <span className="font-mono">{usd(Number(target))}</span> an ounce.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1.5 block font-body text-sm text-ink-2">Alert me at (per ounce)</span>
              <input id="alert-target" inputMode="numeric" className={field} value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d]/g, ""))} />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-body text-sm text-ink-2">Email</span>
              <input id="alert-email" type="email" required className={`${field} font-body`} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@email.com" />
            </label>
            <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
              <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
            {err && <p className="font-body text-sm text-coral" role="alert">{err}</p>}
            <button
              type="submit"
              disabled={status === "sending"}
              className="rounded-full bg-ink px-7 py-3.5 font-body text-sm font-semibold text-paper hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              {status === "sending" ? "Saving…" : "Set my alert"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
