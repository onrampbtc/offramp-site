"use client";

import { useState } from "react";
import { GRAMS_PER_OZT, JUNK_OZ_PER_DOLLAR, SILVER_PURITIES } from "@/lib/silver";

const UNITS = [
  { slug: "g", label: "grams", grams: 1 },
  { slug: "ozt", label: "troy oz", grams: GRAMS_PER_OZT },
  { slug: "oz", label: "kitchen oz", grams: 28.3495 },
  { slug: "lb", label: "pounds", grams: 453.592 },
] as const;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const field =
  "mt-2 w-full rounded-xl border border-line-2 bg-paper px-4 py-3 tabular-nums text-lg text-ink focus:border-ink focus:outline-none";

export function SilverCalculator({ spot, mode }: { spot: number; mode: "weight" | "face" }) {
  const [purity, setPurity] = useState(0);
  const [unit, setUnit] = useState(0);
  const [amount, setAmount] = useState(mode === "weight" ? "100" : "10");

  const n = Math.max(0, parseFloat(amount) || 0);
  const ounces =
    mode === "weight"
      ? (n * UNITS[unit].grams * SILVER_PURITIES[purity].purity) / GRAMS_PER_OZT
      : n * JUNK_OZ_PER_DOLLAR;

  return (
    <div className="mt-8 rounded-2xl border border-line bg-raise p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-3">
        {mode === "weight" ? (
          <>
            <label className="font-body text-sm text-ink-2">
              What kind of silver
              <select className={field} value={purity} onChange={(e) => setPurity(Number(e.target.value))}>
                {SILVER_PURITIES.map((p, i) => (
                  <option key={p.slug} value={i}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="font-body text-sm text-ink-2">
              Weight
              <input
                className={field}
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label className="font-body text-sm text-ink-2">
              Unit
              <select className={field} value={unit} onChange={(e) => setUnit(Number(e.target.value))}>
                {UNITS.map((u, i) => (
                  <option key={u.slug} value={i}>
                    {u.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <label className="font-body text-sm text-ink-2 sm:col-span-2">
            Face value of your pre-1965 dimes, quarters and halves, in dollars
            <input
              className={field}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="mt-6 border-t border-line pt-6" aria-live="polite">
        <p className="font-body text-sm text-ink-3">Silver value today</p>
        <p className="mt-1 font-display text-5xl font-semibold tracking-tight text-ink">{usd(ounces * spot)}</p>
        <p className="mt-2 font-body text-sm text-ink-2">
          {ounces.toLocaleString("en-US", { maximumFractionDigits: 3 })} troy ounces of silver at {usd(spot)} an ounce.
          This is the metal&apos;s value, not an offer.
        </p>
      </div>
    </div>
  );
}
