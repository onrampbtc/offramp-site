import Link from "next/link";
import { BreadcrumbJsonLd, WebApplicationJsonLd } from "@/components/JsonLd";
import { pageMeta } from "@/lib/routes";
import { SilverCalculator } from "@/components/SilverCalculator";
import { getSilverSpot, JUNK_OZ_PER_DOLLAR, US_SILVER_COINS } from "@/lib/silver";

/*
  US searches/mo and Semrush difficulty, 28 Dec 2026: junk silver calculator
  5,400/29, silver coin melt values 4,400/35, junk silver 4,400/19, silver
  dollar melt value 1,600/17.
*/

export const revalidate = 1800;

export const metadata = pageMeta(
  "/calculators/junk-silver",
  "Junk Silver Calculator: US Silver Coin Melt Values Today",
  "What your pre-1965 US coins are worth in silver today. Melt values for dimes, quarters, half dollars, silver dollars and war nickels."
);

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default async function JunkSilverPage() {
  const spot = await getSilverSpot();
  const asOf = spot
    ? new Date(spot.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" })
    : "";

  return (
    <div className="mx-auto max-w-4xl px-4 pt-16 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Calculators", url: "https://offrampgold.com/calculators" },
          { name: "Junk silver calculator", url: "https://offrampgold.com/calculators/junk-silver" },
        ]}
      />
      <WebApplicationJsonLd
        name="Junk Silver Calculator"
        description="Melt value of 90%, 40% and 35% US silver coins at today's price."
        url="https://offrampgold.com/calculators/junk-silver"
      />
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">Junk silver calculator</h1>
      {spot ? (
        <>
          <p className="mt-5 max-w-2xl font-body text-lg leading-relaxed text-ink-2">
            As of {asOf}, each $1 of face value in pre-1965 dimes, quarters and halves holds about{" "}
            {usd(JUNK_OZ_PER_DOLLAR * spot.usdPerOz)} of silver, with silver at {usd(spot.usdPerOz)} a troy ounce.
          </p>
          <SilverCalculator spot={spot.usdPerOz} mode="face" />

          <h2 className="mt-14 font-display text-3xl font-semibold tracking-tight text-ink">
            US silver coin melt values today
          </h2>
          <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-raise">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line">
                  {["Coin", "Weight and purity", "Silver (troy oz)", "Melt value"].map((h, i) => (
                    <th
                      key={h}
                      className={`px-5 py-4 font-body text-xs font-semibold uppercase tracking-wide text-ink-3 ${i > 1 ? "text-right" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {US_SILVER_COINS.map((c) => (
                  <tr key={c.name}>
                    <td className="max-sm:text-[13px] px-2 sm:px-5 py-3 font-body text-sm text-ink">{c.name}</td>
                    <td className="max-sm:text-[13px] px-2 sm:px-5 py-3 tabular-nums text-sm text-ink-2">{c.spec}</td>
                    <td className="max-sm:text-[13px] px-2 sm:px-5 py-3 text-right tabular-nums text-sm text-ink-2">{c.asw.toFixed(4)}</td>
                    <td className="max-sm:text-[13px] px-2 sm:px-5 py-3 text-right tabular-nums text-sm text-ink">{usd(c.asw * spot.usdPerOz)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="mt-5 max-w-2xl font-body text-lg leading-relaxed text-ink-2">
          The silver price isn&apos;t loading right now, so we won&apos;t show a number. Try again in a few minutes.
        </p>
      )}

      <h2 className="mt-14 font-display text-3xl font-semibold tracking-tight text-ink">
        Why dealers multiply face value by 0.715
      </h2>
      <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-ink-2">
        Ten dimes, four quarters and two halves each held the same 0.7234 troy ounces of silver when they left the Mint.
        Coins that circulated for decades lost a little metal, so the trade rounds down to 0.715 ounces per dollar. The
        calculator uses 0.715. The coin table uses the weight as minted.
      </p>

      <h2 className="mt-12 font-display text-3xl font-semibold tracking-tight text-ink">
        Check the date before you count it as junk
      </h2>
      <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-ink-2">
        &ldquo;Junk&rdquo; only means the coin has no collector premium. Some dates and mint marks do, including several
        Morgan dollars and the 1916-D dime. Don&apos;t clean anything: cleaning lowers collector value and never raises
        the silver value. If a coin looks unusual, show it to a coin dealer before you sell by weight.
      </p>
      <p className="mt-10 max-w-2xl font-body text-base leading-relaxed text-ink-2">
        Offramp is a gold business and doesn&apos;t buy silver. For flatware, jewelry and bars, use the{" "}
        <Link href="/calculators/silver" className="text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          silver calculator
        </Link>
        .
      </p>
    </div>
  );
}
