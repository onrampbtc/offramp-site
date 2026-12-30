"use client";

import { useEffect, useRef, useState } from "react";
import { useGoldPrice } from "@/hooks/useGoldPrice";

/*
  One calculator behind every gold calculator page, so 22 grams of 14K comes
  out the same everywhere. It shows the value of the gold itself, the price it
  used and that price's date. It never shows what anyone will pay.
*/

const GRAMS_PER_TROY_OZ = 31.1035;
const UNITS = {
  g: { label: "g", name: "grams", grams: 1 },
  dwt: { label: "dwt", name: "pennyweight", grams: GRAMS_PER_TROY_OZ / 20 },
  ozt: { label: "oz t", name: "troy ounces", grams: GRAMS_PER_TROY_OZ },
} as const;
type Unit = keyof typeof UNITS;

export interface CalcOption {
  label: string;
  purity: number;
  /** value for ?k= in shared links */
  slug?: string;
}

export const KARAT_OPTIONS: CalcOption[] = [
  { label: "10K", purity: 10 / 24, slug: "10k" },
  { label: "14K", purity: 14 / 24, slug: "14k" },
  { label: "18K", purity: 18 / 24, slug: "18k" },
  { label: "22K", purity: 22 / 24, slug: "22k" },
  { label: "24K", purity: 0.999, slug: "24k" },
];

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const num = (n: number, d: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: d });

export function GoldCalc({
  options = KARAT_OPTIONS,
  start = 1,
  startGrams = 10,
  presets,
  share = false,
  offer = false,
  purityLabel = "Gold purity (karat)",
}: {
  options?: CalcOption[];
  /** index of the option selected first */
  start?: number;
  startGrams?: number;
  presets?: { label: string; grams: number }[];
  /** keep ?k= and ?g= in the address bar and offer a copy button */
  share?: boolean;
  /** add an "offer you were given" box and show it as a share of the gold content */
  offer?: boolean;
  purityLabel?: string;
}) {
  const { goldPerOz, isLive, priceDate } = useGoldPrice();
  const [pick, setPick] = useState(start);
  const [weight, setWeight] = useState(String(startGrams));
  const [unit, setUnit] = useState<Unit>("g");
  const [quote, setQuote] = useState("");
  const [copied, setCopied] = useState(false);
  const touched = useRef(false);

  // The defaults render on the server; a shared link applies after mount.
  useEffect(() => {
    if (!share) return;
    const q = new URLSearchParams(window.location.search);
    const k = (q.get("k") ?? "").toLowerCase().replace("k", "");
    const i = options.findIndex((o) => o.slug?.replace("k", "") === k);
    const g = parseFloat(q.get("g") ?? "");
    /* eslint-disable react-hooks/set-state-in-effect */
    if (i >= 0) setPick(i);
    if (g > 0) setWeight(String(g));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [share, options]);

  const option = options[pick];
  const grams = Math.max(0, parseFloat(weight) || 0) * UNITS[unit].grams;
  const perGram = (goldPerOz / GRAMS_PER_TROY_OZ) * option.purity;
  const content = grams * perGram;
  const offered = parseFloat(quote.replace(/[$,\s]/g, "")) || 0;

  useEffect(() => {
    if (!share || !touched.current) return;
    const q = new URLSearchParams();
    q.set("k", option.slug ?? "");
    q.set("g", String(Math.round(grams * 1000) / 1000));
    window.history.replaceState(null, "", `${window.location.pathname}?${q}`);
  }, [share, option, grams]);

  const change = (fn: () => void) => {
    touched.current = true;
    fn();
  };

  const field =
    "w-full rounded-lg border border-line-2 bg-paper px-4 py-3 font-body text-lg tabular-nums text-ink focus:border-ink focus:outline-none";
  const chip = (on: boolean) =>
    `min-h-11 flex-1 rounded-lg border px-1 py-3 sm:px-3 font-body text-sm tabular-nums transition-colors ${
      on ? "border-ink bg-ink text-paper" : "border-line-2 bg-paper text-ink-2 hover:text-ink"
    }`;

  return (
    <div className="mt-8 rounded-xl border border-line bg-raise p-6 sm:p-8">
      <fieldset>
        <legend className="mb-2 font-body text-sm font-semibold text-ink">{purityLabel}</legend>
        <div className={options.length === 5 ? "grid grid-cols-5 gap-1.5 sm:gap-2" : "flex flex-wrap gap-2"}>
          {options.map((o, i) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={i === pick}
              onClick={() => change(() => setPick(i))}
              className={chip(i === pick)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block font-body text-sm font-semibold text-ink">Weight in {UNITS[unit].name}</span>
          <input
            className={field}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={weight}
            onChange={(e) => change(() => setWeight(e.target.value))}
          />
        </label>
        <fieldset>
          <legend className="mb-2 font-body text-sm font-semibold text-ink">Unit</legend>
          <div className="flex gap-2">
            {(Object.keys(UNITS) as Unit[]).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={u === unit}
                aria-label={UNITS[u].name}
                onClick={() => change(() => setUnit(u))}
                className={chip(u === unit)}
              >
                {UNITS[u].label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {presets && (
        <div className="mt-4 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() =>
                change(() => {
                  setUnit("g");
                  setWeight(String(p.grams));
                })
              }
              className="rounded-lg border border-line-2 bg-paper px-3 py-2 font-body text-sm text-ink-2 hover:text-ink"
            >
              {p.label}: {p.grams} g
            </button>
          ))}
        </div>
      )}

      {offer && (
        <label className="mt-6 block">
          <span className="mb-2 block font-body text-sm font-semibold text-ink">Offer you were given, in dollars</span>
          <input
            className={field}
            inputMode="decimal"
            value={quote}
            placeholder="Total for this piece"
            onChange={(e) => setQuote(e.target.value)}
          />
        </label>
      )}

      <div className="mt-6 border-t border-line pt-6" aria-live="polite">
        <p className="font-body text-sm text-ink-2">Gold content, before fees</p>
        {isLive ? (
          <>
            <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-ink">{usd(content)}</p>
            <p className="mt-2 font-body text-sm tabular-nums text-ink-2">
              {num(grams, 2)} g of {option.label} at {usd(perGram)} a gram. Gold price used: {usd(goldPerOz)} a troy
              ounce, {priceDate}.
            </p>
            {offer && offered > 0 && content > 0 && (
              <p className="mt-3 font-body text-base text-ink">
                That offer is {Math.round((offered / content) * 100)}% of the gold content
                {offered <= content
                  ? `. The buyer keeps ${usd(content - offered)} for testing, refining and margin.`
                  : ". That's more than the gold alone, so check the weight and karat you typed."}
              </p>
            )}
          </>
        ) : (
          <p className="mt-1 font-body text-base text-ink">
            The gold price isn&apos;t loading right now, so we won&apos;t show a number. Try again in a few minutes.
          </p>
        )}
        <p className="mt-3 font-body text-sm text-ink-3">
          This is an estimate, not an offer. Stones, clasps of another metal, solder and wear all lower the real figure.
        </p>
        {share && (
          <button
            type="button"
            className="mt-4 font-body text-sm text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink"
            onClick={() => {
              const url = `${window.location.origin}${window.location.pathname}?k=${option.slug}&g=${Math.round(grams * 1000) / 1000}`;
              navigator.clipboard?.writeText(url).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              });
            }}
          >
            {copied ? "Link copied" : "Copy a link to this estimate"}
          </button>
        )}
      </div>
    </div>
  );
}
