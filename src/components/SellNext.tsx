import Link from "next/link";

/*
  The bridge from a formula to a person. Placed under every calculator and
  price page — those four pages earn ~95% of organic visits (Semrush, Dec
  2026) while /ask and /ledger earned none. Each door matches a different
  level of readiness: curious → photo estimate, unsure → a note to a person,
  ready → kit or Austin drop-off, waiting → price alert in the Gold Ledger.
*/

const DOORS = [
  {
    href: "/ask",
    title: "Photograph it",
    body: "Get a range for your actual pieces in about a minute. No account.",
    cta: "See what it's worth",
  },
  {
    href: "/appraise",
    title: "Ask a person",
    body: "Write what you have, add a photo, and we reply with an honest number.",
    cta: "Send a note or photos",
  },
  {
    href: "/get-kit",
    title: "Ready to sell",
    body: "Free insured mail-in kit, or bring it to our Austin office by appointment.",
    cta: "Get a free kit",
  },
] as const;

export function SellNext({ source }: { source?: string }) {
  const q = source ? `?from=${encodeURIComponent(source)}` : "";
  return (
    <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:px-8" aria-labelledby="sellnext-h">
      <div className="rounded-2xl border border-line bg-raise p-6 sm:p-10">
        <p className="label-maison text-gold-400">Your gold, not the average</p>
        <h2 id="sellnext-h" className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink">
          The calculator gives you melt value. Here&apos;s what your pieces would actually pay.
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {DOORS.map((d) => (
            <Link
              key={d.href}
              href={`${d.href}${q}`}
              className="group flex flex-col rounded-xl border border-line bg-paper p-6 transition-colors hover:border-ink"
            >
              <h3 className="font-display text-xl font-semibold text-ink">{d.title}</h3>
              <p className="mt-2 flex-1 font-body text-sm leading-relaxed text-ink-2">{d.body}</p>
              <span className="mt-4 font-body text-sm font-semibold text-gold-400 group-hover:text-ink">{d.cta} →</span>
            </Link>
          ))}
        </div>
        <p className="mt-6 font-body text-sm text-ink-2">
          Not ready? Gold is well below its January 2026 record.{" "}
          <Link href="/learn/is-now-a-good-time-to-sell-gold" className="font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
            Set a price alert and decide later
          </Link>
          . Or call <a href="tel:+15129835997" className="font-mono text-ink">(512) 983-5997</a>.
        </p>
      </div>
    </section>
  );
}
