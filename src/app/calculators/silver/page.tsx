import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd, WebApplicationJsonLd } from "@/components/JsonLd";
import { SilverCalculator } from "@/components/SilverCalculator";
import { getSilverSpot, GRAMS_PER_OZT, SILVER_PURITIES } from "@/lib/silver";

/*
  US searches/mo and Semrush difficulty, 28 Dec 2026: silver calculator
  14,800/26, scrap silver calculator 8,100/32, sterling silver price per gram
  5,400/32, sterling silver calculator 3,600/30. Offramp does not buy silver
  yet, so the page says so and makes no offer.
*/

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Silver Calculator | Sterling and Scrap Silver Value Today",
  description:
    "Free silver calculator with today's price. Find the melt value of sterling, scrap, coin and fine silver by the gram, ounce or pound.",
  alternates: { canonical: "https://offrampgold.com/calculators/silver" },
};

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const WEIGHTS = [1, 10, 50, 100, 500, 1000];

export default async function SilverCalculatorPage() {
  const spot = await getSilverSpot();
  const perGram = spot ? spot.usdPerOz / GRAMS_PER_OZT : 0;
  const asOf = spot
    ? new Date(spot.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" })
    : "";

  return (
    <div className="mx-auto max-w-4xl px-4 pt-16 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Calculators", url: "https://offrampgold.com/calculators" },
          { name: "Silver calculator", url: "https://offrampgold.com/calculators/silver" },
        ]}
      />
      <WebApplicationJsonLd
        name="Silver Calculator"
        description="Melt value of sterling, scrap, coin and fine silver at today's price."
        url="https://offrampgold.com/calculators/silver"
      />
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">Silver calculator</h1>
      {spot ? (
        <>
          <p className="mt-5 max-w-2xl font-body text-lg leading-relaxed text-ink-2">
            As of {asOf}, silver is {usd(spot.usdPerOz)} a troy ounce. Sterling silver is worth{" "}
            {usd(perGram * 0.925)} a gram in metal, or {usd(perGram * 0.925 * 453.592)} a pound.
          </p>
          <SilverCalculator spot={spot.usdPerOz} mode="weight" />

          <h2 className="mt-14 font-display text-3xl font-semibold tracking-tight text-ink">
            Silver value by purity and weight
          </h2>
          <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-raise">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-line">
                  <th className="px-5 py-4 font-body text-xs font-semibold uppercase tracking-wide text-ink-3">Weight</th>
                  {SILVER_PURITIES.filter((p) => ["sterling", "coin", "fine"].includes(p.slug)).map((p) => (
                    <th key={p.slug} className="px-5 py-4 text-right font-body text-xs font-semibold uppercase tracking-wide text-ink-3">
                      {p.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {WEIGHTS.map((g) => (
                  <tr key={g}>
                    <td className="px-5 py-3 font-body text-sm text-ink">{g.toLocaleString("en-US")} g</td>
                    {[0.925, 0.9, 0.999].map((p) => (
                      <td key={p} className="px-5 py-3 text-right font-mono text-sm text-ink">
                        {usd(perGram * p * g)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="mt-5 max-w-2xl font-body text-lg leading-relaxed text-ink-2">
          The live silver price is unavailable right now. Please try again in a few minutes.
        </p>
      )}

      <h2 className="mt-14 font-display text-3xl font-semibold tracking-tight text-ink">How the math works</h2>
      <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-ink-2">
        Weight in grams, times purity, divided by 31.1035, times the silver price. Sterling is 92.5% silver, so 100
        grams holds 92.5 grams of silver, or 2.974 troy ounces. A kitchen scale reads regular ounces, which are lighter
        than troy ounces (28.35 grams against 31.10), so pick the right unit above.
      </p>

      <h2 className="mt-12 font-display text-3xl font-semibold tracking-tight text-ink">
        What makes the number smaller than you expect
      </h2>
      <ul className="mt-4 max-w-2xl list-disc space-y-3 pl-5 font-body text-base leading-relaxed text-ink-2">
        <li>
          <strong className="text-ink">Weighted pieces.</strong> Candlesticks, some bowls and most knife handles are
          filled with cement, pitch or steel. Only the thin shell is silver. Look for the word &ldquo;weighted&rdquo; or
          &ldquo;reinforced.&rdquo;
        </li>
        <li>
          <strong className="text-ink">Silver plate.</strong> EP, EPNS, A1, &ldquo;quadruple plate&rdquo; and
          &ldquo;silver on copper&rdquo; mean a thin coating. The metal value is close to nothing.
        </li>
        <li>
          <strong className="text-ink">The buyer&apos;s cut.</strong> Silver is heavy for what it is worth, so shipping
          and refining take a larger share than they do with gold. Get more than one quote.
        </li>
        <li>
          <strong className="text-ink">Pieces worth more whole.</strong> Some makers and patterns sell above metal value.
          Check before you let anyone melt a full set.
        </li>
      </ul>

      <p className="mt-10 max-w-2xl font-body text-base leading-relaxed text-ink-2">
        Offramp buys gold and does not buy silver today, so this page has nothing to sell you. Have old US coins? Use the{" "}
        <Link href="/calculators/junk-silver" className="text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          junk silver calculator
        </Link>
        . Have gold in the same drawer? Start with the{" "}
        <Link href="/gold-calculator" className="text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          gold calculator
        </Link>
        .
      </p>
    </div>
  );
}
