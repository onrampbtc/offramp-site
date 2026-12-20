import type { Metadata } from "next";
import Link from "next/link";
import { getSpot } from "@/lib/ask";
import { DrawdownChart, RECORD } from "@/components/DrawdownChart";
import { TimingTools } from "@/components/TimingTools";
import { BreadcrumbJsonLd, JsonLd } from "@/components/JsonLd";

/*
  Content type: thesis page · funnel stage: middle (decide → sell or alert).
  Targets: "is now a good time to sell gold" (480/mo, KD12), "gold price drop"
  (1,900/mo), "gold price forecast 2027" (880/mo). Answer-first, dated, every
  number sourced; the live price refreshes from our daily spot snapshot.
*/

export const revalidate = 3600;

const PAGE_URL = "https://offrampgold.com/learn/is-now-a-good-time-to-sell-gold";
const YEAR_AGO = { date: "Dec 1, 2025", price: 4232 };

export const metadata: Metadata = {
  title: "Is Now a Good Time to Sell Gold? (Updated Daily)",
  description:
    "Gold set a record near $5,400 in January 2026, then fell. Today's price, how far it is from the peak, the World Gold Council's 2027 scenarios applied to your own gold, and a free alert for your target price.",
  alternates: { canonical: PAGE_URL },
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" });

export default async function TimingPage() {
  const { spot, asOf } = await getSpot();
  const s = Math.round(spot);
  const fromRecord = spot ? Math.round((spot / RECORD.price - 1) * 1000) / 10 : null;
  const fromYearAgo = spot ? Math.round((spot / YEAR_AGO.price - 1) * 1000) / 10 : null;
  const today = fmtDate(asOf);
  const per14kGram = spot ? (spot / 31.1035) * 0.5833 : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Learn", url: "https://offrampgold.com/learn" },
          { name: "Is now a good time to sell gold?", url: PAGE_URL },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Is now a good time to sell gold?",
          url: PAGE_URL,
          datePublished: "2026-12-20",
          dateModified: asOf,
          author: { "@type": "Organization", name: "Offramp", url: "https://offrampgold.com" },
          publisher: { "@type": "Organization", name: "Offramp", url: "https://offrampgold.com" },
        }}
      />

      <p className="label-maison text-gold-400">Updated {today}</p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Is now a good time to sell gold?
      </h1>
      {spot ? (
        <p className="mt-5 max-w-3xl font-body text-lg leading-relaxed text-ink-2">
          As of {today}, gold is <span className="font-mono text-ink">${s.toLocaleString()}</span> an ounce. That is{" "}
          <span className="font-mono text-ink">{fromRecord}%</span> from its record of ${RECORD.price.toLocaleString()} on
          January 28, 2026, and <span className="font-mono text-ink">{fromYearAgo}%</span> from a year ago{" "}
          {`($${YEAR_AGO.price.toLocaleString()} on ${YEAR_AGO.date}).`} A gram of 14k gold melts at{" "}
          <span className="font-mono text-ink">${per14kGram.toFixed(2)}</span> today. Nobody knows the next move, so the
          honest answer depends on why you&apos;re selling, not on the chart.
        </p>
      ) : (
        <p className="mt-5 max-w-3xl font-body text-lg leading-relaxed text-ink-2">
          Gold set a record of ${RECORD.price.toLocaleString()} on January 28, 2026, then fell. The honest answer depends on
          why you&apos;re selling, not on the chart.
        </p>
      )}

      <div className="mt-10">
        <DrawdownChart spot={spot} asOf={asOf} />
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          {
            t: "Sell now if",
            b: "You need the money, the pieces mean nothing to anyone in the family, or you'd rather lock in today than watch the price. Waiting for the old record is a bet, not a plan.",
          },
          {
            t: "Wait if",
            b: "You don't need the cash this year and you're comfortable that gold can fall further as well as rise. Set an alert below so you don't have to watch it.",
          },
          {
            t: "Split it if",
            b: "You have a mix. Many sellers sell broken or unwanted pieces now and keep coins or family pieces. Price each piece first so you know what each one is worth.",
          },
        ].map((c) => (
          <div key={c.t} className="rounded-xl border border-line p-6">
            <h2 className="font-display text-xl font-semibold text-ink">{c.t}</h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">{c.b}</p>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <TimingTools spot={spot} />
      </div>

      <section className="mt-14 max-w-3xl">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Who is still buying gold</h2>
        <p className="mt-3 font-body text-base leading-relaxed text-ink-2">
          The 2026 drop came while big buyers kept adding. Through the first eleven months of 2026, gold funds took in about
          $40 billion, almost all of it from Asia and Europe. Central banks added 675 tonnes through the third quarter. Demand
          for bars and coins rose 7% in the first three quarters, led by China. None of that predicts next year&apos;s price,
          but it explains why many analysts see a range rather than a collapse.
        </p>
        <p className="mt-3 font-body text-base leading-relaxed text-ink-2">
          The World Gold Council&apos;s 2027 outlook sketches three paths: roughly flat if conditions hold, down 10 to 15% if
          rates stay high and the dollar strengthens, and up 10 to 20% if the economy weakens and yields fall.
        </p>
      </section>

      <section className="mt-14 rounded-2xl border border-line bg-raise p-6 sm:p-10">
        <h2 className="font-display text-2xl font-semibold text-ink">Find out what your pieces are worth first</h2>
        <p className="mt-2 max-w-2xl font-body text-sm leading-relaxed text-ink-2">
          Whatever you decide, decide with your number, not the average. It takes a minute and costs nothing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/ask" className="rounded-full bg-ink px-7 py-3.5 font-body text-sm font-semibold text-paper hover:opacity-90">
            Photograph it
          </Link>
          <Link href="/appraise" className="rounded-full border border-line-2 px-7 py-3.5 font-body text-sm font-semibold text-ink hover:border-ink">
            Send a note to a person
          </Link>
          <Link href="/calculators" className="rounded-full border border-line-2 px-7 py-3.5 font-body text-sm font-semibold text-ink hover:border-ink">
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
            (10 Dec 2026): 2026 record, scenarios, ETF and central bank figures.
          </li>
          <li>Royal Canadian Mint gold spot series (USD/oz) for the chart history, retrieved 20 Dec 2026.</li>
          <li>Today&apos;s price: Offramp&apos;s daily spot snapshot, {today}.</li>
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
