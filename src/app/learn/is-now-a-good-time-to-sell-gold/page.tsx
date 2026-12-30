import Link from "next/link";
import { getSpot } from "@/lib/ask";
import { DrawdownChart, RECORD } from "@/components/DrawdownChart";
import { TimingTools } from "@/components/TimingTools";
import { ArticleJsonLd, BreadcrumbJsonLd } from "@/components/JsonLd";
import { GRAMS_PER_TROY_OZ, purityOf } from "@/lib/melt";
import { SITE, longDate, pageMeta, routeFor } from "@/lib/routes";

/*
  Content type: thesis page · funnel stage: middle (decide → sell or alert).
  Targets: "is now a good time to sell gold" (480/mo, KD12), "gold price drop"
  (1,900/mo), "gold price forecast 2027" (880/mo). Answer-first, dated, every
  number sourced; the price comes from our saved daily reading.
*/

export const revalidate = 3600;

const PATH = "/learn/is-now-a-good-time-to-sell-gold";
const PAGE_URL = `${SITE}${PATH}`;
const YEAR_AGO = { date: "Dec 1, 2025", price: 4232 };

export const metadata = pageMeta(
  PATH,
  "Is now a good time to sell gold?",
  "Nobody can time gold, us included. See today's price against the January 2026 record and a year ago, the questions that matter more than the chart, and a free alert for your price."
);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" });

export default async function TimingPage() {
  const route = routeFor(PATH);
  const { spot, asOf } = await getSpot();
  const s = Math.round(spot);
  const fromRecord = spot ? Math.round((spot / RECORD.price - 1) * 1000) / 10 : null;
  const fromYearAgo = spot ? Math.round((spot / YEAR_AGO.price - 1) * 1000) / 10 : null;
  const today = fmtDate(asOf);
  const per14kGram = spot ? (spot / GRAMS_PER_TROY_OZ) * purityOf(14) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Learn", url: "https://offrampgold.com/learn" },
          { name: "Is now a good time to sell gold?", url: PAGE_URL },
        ]}
      />
      <ArticleJsonLd
        headline="Is now a good time to sell gold?"
        description="Today's gold price against its January 2026 record and a year ago, and the questions that matter more than the chart."
        url={PAGE_URL}
        datePublished={route.published}
        dateModified={route.updated}
      />

      <p className="eyebrow text-gold-400">
        <Link href="/learn">Learn</Link>
      </p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Is now a good time to sell gold?
      </h1>
      {spot ? (
        <p className="mt-5 max-w-3xl font-body text-lg leading-relaxed text-ink-2">
          Nobody can tell you, and that includes us. As of {today}, gold is <span className="tabular-nums text-ink">${s.toLocaleString()}</span> an ounce. That&apos;s{" "}
          <span className="tabular-nums text-ink">{fromRecord}%</span> from its record of ${RECORD.price.toLocaleString()} on
          January 28, 2026, and <span className="tabular-nums text-ink">{fromYearAgo}%</span> from a year ago{" "}
          {`($${YEAR_AGO.price.toLocaleString()} on ${YEAR_AGO.date}).`} A gram of 14K holds{" "}
          <span className="tabular-nums text-ink">${per14kGram.toFixed(2)}</span> of gold. The better question is why
          you&apos;re selling.
        </p>
      ) : (
        <p className="mt-5 max-w-3xl font-body text-lg leading-relaxed text-ink-2">
          Nobody can tell you, and that includes us. Gold set a record of ${RECORD.price.toLocaleString()} on January 28,
          2026, then fell. The better question is why you&apos;re selling.
        </p>
      )}
      <p className="mt-4 font-body text-sm text-ink-3">
        By Offramp. Published {longDate(route.published)}. Text updated {longDate(route.updated)}. The price updates daily.
      </p>

      <div className="mt-10">
        <DrawdownChart spot={spot} asOf={asOf} />
      </div>

      <section className="mt-12">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Questions that matter more than the chart</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            {
              t: "Do you need the money?",
              b: "If you do, the date is set by your life, not by gold. Spend your effort on getting two or three offers. The gap between buyers can be bigger than a month of price moves.",
            },
            {
              t: "Would anyone miss it?",
              b: "A chart can't tell you what a ring means to your sister. Ask the family before you look at the price. You can sell gold later, but you can't unsell it.",
            },
            {
              t: "Do you know what you have?",
              b: "Until you know the weight, the karat and whether a piece is worth more whole, you can't judge any price. Sort that out first. It's useful whatever gold does.",
            },
          ].map((c) => (
            <div key={c.t} className="rounded-xl border border-line p-6">
              <h3 className="font-display text-xl font-semibold text-ink">{c.t}</h3>
              <p className="mt-2 font-body text-base leading-relaxed text-ink-2">{c.b}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12">
        <TimingTools spot={spot} />
      </div>

      <section className="mt-14 max-w-3xl">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">What the World Gold Council says</h2>
        <p className="mt-3 font-body text-base leading-relaxed text-ink-2">
          The council is an industry group for gold miners, so read it with that in mind. In its December 2026 outlook it says
          gold funds took in nearly $40 billion during the year, split almost evenly between European and Asian funds, and
          central banks and other official buyers added 675 tonnes through the third quarter.
        </p>
        <p className="mt-3 font-body text-base leading-relaxed text-ink-2">
          For 2027 it sketches three paths: about where it is now, plus or minus 5%, if conditions hold; down 10% to 15% if
          rates stay high and the dollar gets stronger; and up 10% to 20% if the economy weakens and yields fall. Those are its
          scenarios, not ours. They point in three directions, which is the honest state of anyone&apos;s knowledge.
        </p>
      </section>

      <section className="mt-14 rounded-2xl border border-line bg-raise p-6 sm:p-10">
        <h2 className="font-display text-2xl font-semibold text-ink">Find out what your pieces are worth first</h2>
        <p className="mt-2 max-w-2xl font-body text-sm leading-relaxed text-ink-2">
          Whatever you decide, decide with your number, not the average. It takes a minute and costs nothing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/ask" className="btn btn-primary">
            Photograph it
          </Link>
          <Link href="/appraise" className="btn btn-secondary">
            Send a note to a person
          </Link>
          <Link href="/calculators" className="btn btn-secondary">
            Use a calculator
          </Link>
        </div>
      </section>

      <section className="mt-14 max-w-3xl">
        <h2 className="font-display text-xl font-semibold text-ink">Sources</h2>
        <ul className="mt-3 space-y-2 font-body text-sm text-ink-2">
          <li>
            World Gold Council,{" "}
            <a className="text-gold-400 underline underline-offset-4" href="https://www.gold.org/goldhub/research/gold-outlook-2027">
              Gold Outlook 2027
            </a>{" "}
            (10 Dec 2026): scenarios, fund and central bank figures.
          </li>
          <li>Royal Canadian Mint gold spot series (USD/oz) for the chart history, retrieved 20 Dec 2026.</li>
          <li>Today&apos;s price: our saved daily reading, {today}.</li>
        </ul>
        <p className="mt-4 font-body text-xs text-ink-3">
          This page explains market data. It isn&apos;t investment or tax advice. For tax questions on a large sale, talk to a
          tax professional; we&apos;re happy to{" "}
          <Link href="/consult" className="underline underline-offset-4">walk through the process</Link> with you.
        </p>
      </section>
    </div>
  );
}
