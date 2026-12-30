"use client";

import Link from "next/link";
import { useGoldPrice } from "@/hooks/useGoldPrice";
import { GRAMS_PER_OZ } from "@/lib/ask";

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

/**
 * Today's gold price as one ruled row: per troy ounce, per gram of pure gold,
 * per gram of 14K. Shows nothing at all when no real price is loaded.
 */
export function LiveStrip() {
  const { goldPerOz, isLive, priceDate } = useGoldPrice();
  if (!isLive || !(goldPerOz > 0)) return null;
  const gram = goldPerOz / GRAMS_PER_OZ;
  const rows = [
    ["Troy ounce", usd(goldPerOz)],
    ["Gram, pure gold", usd(gram)],
    ["Gram, 14K", usd((gram * 14) / 24)],
  ];
  return (
    <section aria-label="Gold price" className="border-b border-line bg-paper">
      <div className="wrap flex flex-col gap-x-10 gap-y-3 py-5 lg:flex-row lg:items-center">
        <p className="text-[15px] font-semibold text-ink">Gold price, {priceDate}</p>
        <dl className="grid grid-cols-3 gap-4 lg:flex lg:gap-10">
          {rows.map(([k, v]) => (
            <div key={k} className="lg:flex lg:items-baseline lg:gap-2.5">
              <dt className="text-[13px] text-ink-2 lg:text-[15px]">{k}</dt>
              <dd className="text-[15px] font-semibold tabular-nums text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <Link href="/gold-price" className="link text-[15px] lg:ml-auto">Price history</Link>
      </div>
    </section>
  );
}
