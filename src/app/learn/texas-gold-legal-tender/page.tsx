import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd, JsonLd } from "@/components/JsonLd";

/*
  Content type: thesis page · funnel stage: top (Texas authority).
  Targets: "texas bullion depository" (1,300/mo), "texas gold legal tender"
  (spikes at each rollout date). Facts are limited to what public reporting
  and the bill text support; open questions are labeled as open.
*/

const PAGE_URL = "https://offrampgold.com/learn/texas-gold-legal-tender";
const UPDATED = "2026-12-20";

export const metadata: Metadata = {
  title: "Texas Gold and Silver Legal Tender (HB 1056): What Changes and When",
  description:
    "Texas made gold and silver legal tender under HB 1056. The rollout began September 2026 and the full payment system is due May 1, 2027. What it does, how the Texas Bullion Depository fits in, and what it means if you own gold jewelry or coins.",
  alternates: { canonical: PAGE_URL },
};

const TIMELINE = [
  { when: "June 29, 2025", what: "Governor Abbott signs HB 1056, authored by Rep. Mark Dorazio of San Antonio." },
  { when: "September 2026", what: "The law begins taking effect in phases." },
  { when: "May 1, 2027", what: "The full system is due: gold and silver held at the Texas Bullion Depository spendable by debit card and mobile app." },
];

export default function TexasLegalTenderPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Learn", url: "https://offrampgold.com/learn" },
          { name: "Texas gold legal tender", url: PAGE_URL },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Texas gold and silver legal tender (HB 1056): what changes and when",
          url: PAGE_URL,
          datePublished: UPDATED,
          dateModified: UPDATED,
          author: { "@type": "Organization", name: "Offramp", url: "https://offrampgold.com" },
          publisher: { "@type": "Organization", name: "Offramp", url: "https://offrampgold.com" },
        }}
      />

      <p className="label-maison text-gold-400">Updated December 20, 2026 · Austin, Texas</p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Gold and silver are becoming legal tender in Texas. Here&apos;s what that means.
      </h1>
      <p className="mt-5 max-w-3xl font-body text-lg leading-relaxed text-ink-2">
        Under House Bill 1056, Texans will be able to spend gold and silver they hold at the state-run Texas Bullion
        Depository, using a debit card or phone app at ordinary stores. The state converts the metal to dollars at the
        moment of sale, so merchants just see a normal card payment. The rollout started in September 2026, and the full
        system is due by May 1, 2027.
      </p>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-semibold text-ink">The timeline</h2>
        <ol className="mt-5 space-y-4">
          {TIMELINE.map((t) => (
            <li key={t.when} className="grid gap-1 border-l-2 border-gold-400 pl-5 sm:grid-cols-[170px_1fr] sm:gap-6">
              <span className="font-mono text-sm text-ink">{t.when}</span>
              <span className="font-body text-base text-ink-2">{t.what}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12 max-w-3xl space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink">How it works</h2>
        <p className="font-body text-base leading-relaxed text-ink-2">
          The Texas Comptroller runs the system. You hold gold or silver in an account at the Texas Bullion Depository, the
          state&apos;s vault in Leander, north of Austin, created by the legislature in 2015. When you pay with the linked card,
          the system sells the needed amount of metal and pays the merchant in dollars over the existing card networks.
        </p>
        <p className="font-body text-base leading-relaxed text-ink-2">
          Texas joins Utah, Oklahoma, Arkansas, Florida and Missouri in passing gold and silver currency laws. Supporters
          describe Texas&apos;s version as the most practical because of the payment system.
        </p>
      </section>

      <section className="mt-12 max-w-3xl space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink">What it means if you own gold jewelry or coins</h2>
        <ul className="list-disc space-y-3 pl-6 font-body text-base leading-relaxed text-ink-2">
          <li>
            <span className="text-ink">Jewelry and scrap aren&apos;t bullion.</span> The system is built around metal held at
            the depository. A drawer of 14k rings doesn&apos;t become spendable on its own.
          </li>
          <li>
            <span className="text-ink">Selling stays a separate step.</span> Turning jewelry into dollars, or into bullion
            you could deposit, still means selling it to a buyer at a price tied to its purity and weight.
          </li>
          <li>
            <span className="text-ink">Know your number either way.</span> Whether you plan to spend, hold or sell, start
            with what your pieces are actually worth.
          </li>
        </ul>
      </section>

      <section className="mt-12 max-w-3xl rounded-xl border border-line bg-raise p-6">
        <h2 className="font-display text-xl font-semibold text-ink">Still open</h2>
        <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">
          At a 2025 hearing, a representative of the Comptroller&apos;s office raised concerns that the system could conflict
          with federal currency law; the bill&apos;s author argued it uses existing legal tender rather than coining money.
          Fees, eligible products and account rules for the payment system are set by the Comptroller. Check the
          Comptroller&apos;s and the depository&apos;s official announcements before relying on any detail.
        </p>
      </section>

      <section className="mt-12 rounded-2xl border border-line bg-raise p-6 sm:p-10">
        <h2 className="font-display text-2xl font-semibold text-ink">What is your gold worth today?</h2>
        <p className="mt-2 max-w-2xl font-body text-sm leading-relaxed text-ink-2">
          We buy gold in Austin by appointment and nationwide by insured mail. Get a range in a minute, or send a photo to a
          person.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/ask" className="rounded-full bg-ink px-7 py-3.5 font-body text-sm font-semibold text-paper hover:opacity-90">
            Photograph it
          </Link>
          <Link href="/appraise" className="rounded-full border border-line-2 px-7 py-3.5 font-body text-sm font-semibold text-ink hover:border-ink">
            Send a note or photos
          </Link>
          <Link href="/austin" className="rounded-full border border-line-2 px-7 py-3.5 font-body text-sm font-semibold text-ink hover:border-ink">
            Austin appointments
          </Link>
        </div>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-xl font-semibold text-ink">Sources</h2>
        <ul className="mt-3 space-y-2 font-body text-sm text-ink-2">
          <li>
            KXAN,{" "}
            <a className="text-gold-400 underline underline-offset-4" href="https://www.kxan.com/news/texas-politics/gold-silver-become-legal-tender-in-texas-under-new-law/">
              Gold, silver become legal tender in Texas under new law
            </a>{" "}
            (July 2025).
          </li>
          <li>
            Texas Legislature,{" "}
            <a className="text-gold-400 underline underline-offset-4" href="https://legiscan.com/TX/text/HB1056/id/3026781">
              HB 1056 bill text
            </a>
            , 89th Legislature.
          </li>
        </ul>
        <p className="mt-4 font-body text-xs text-ink-3">
          Offramp is a gold buyer in Austin. We are not affiliated with the Texas Bullion Depository or the Comptroller. This
          page is general information, not legal or tax advice.
        </p>
      </section>
    </div>
  );
}
