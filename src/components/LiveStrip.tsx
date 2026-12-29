"use client";

import { useGoldPrice } from "@/hooks/useGoldPrice";

const usd = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const GRAMS_PER_TROY_OZ = 31.1035;

/**
 * One price, in plain words: gold per troy ounce, per gram of pure gold and
 * per gram of 14K. A light strip under the hero. Bitcoin figures live on
 * /gold-to-bitcoin, not here.
 */
export function LiveStrip() {
  const { goldPerOz, isLive } = useGoldPrice();
  const perGram = goldPerOz / GRAMS_PER_TROY_OZ;

  return (
    <section aria-label="Gold price today" className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-7xl flex-col gap-x-7 gap-y-1.5 px-4 py-4 font-body text-[15px] text-ink sm:px-6 lg:flex-row lg:flex-wrap lg:items-center lg:px-8">
        <span className="font-semibold">Gold today</span>
        <span>
          <b className="font-semibold tabular-nums">${usd(goldPerOz)}</b> per troy ounce
        </span>
        <span>
          <b className="font-semibold tabular-nums">${usd(perGram)}</b> per gram of pure gold
        </span>
        <span>
          <b className="font-semibold tabular-nums">${usd(perGram * (14 / 24))}</b> per gram of 14K
        </span>
        <span className="text-sm text-ink-2">
          {isLive ? "Market price, updated through the day." : "Indicative price."}
        </span>
      </div>
    </section>
  );
}
