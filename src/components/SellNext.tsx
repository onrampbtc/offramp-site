import Link from "next/link";
import { BUYING_OPEN, PHONE_DISPLAY, TEL_HREF } from "@/lib/business";

/*
  The bridge from a formula to a person, under every calculator and price
  page. Each door fits a different question: what's my piece worth, can
  someone look at it, and what happens if I want to sell.
*/

const DOORS = [
  {
    href: "/ask",
    title: "Photograph it",
    body: "Take a picture of the stamp. We read the karat, you add the weight, and you see the gold content.",
    cta: "Start with a photo",
  },
  {
    href: "/appraise",
    title: "Ask a person",
    body: "Write what you have and add a photo. A person replies with what the gold in it is worth.",
    cta: "Send a note or photos",
  },
  BUYING_OPEN
    ? {
        href: "/sell",
        title: "Think about selling",
        body: "See how testing, weighing and an offer work, by mail or at our Austin office by appointment.",
        cta: "See the ways to sell",
      }
    : {
        href: "/get-kit",
        title: "Thinking about selling?",
        body: "We aren't buying yet. Tell us what you have and we'll write when mail-in opens.",
        cta: "Join the waiting list",
      },
];

export function SellNext({ source }: { source?: string }) {
  const q = source ? `?from=${encodeURIComponent(source)}` : "";
  return (
    <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:px-8" aria-labelledby="sellnext-h">
      <div className="rounded-2xl border border-line bg-raise p-6 sm:p-10">
        <p className="eyebrow text-gold-400">What to do next</p>
        <h2 id="sellnext-h" className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink">
          The number above is the gold in your piece. A buyer&apos;s offer will be lower.
        </h2>
        <p className="mt-3 max-w-2xl font-body text-base leading-relaxed text-ink-2">
          Testing, refining and the buyer&apos;s margin come out of it. Knowing the full amount first is how you judge an
          offer.{" "}
          <Link href="/learn/comparing-gold-offers" className="font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
            How to compare gold offers
          </Link>
          .
        </p>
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
          Not ready?{" "}
          <Link href="/learn/is-now-a-good-time-to-sell-gold" className="font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
            Set a price alert and decide later
          </Link>
          . Or call or text{" "}
          <a href={TEL_HREF} className="link whitespace-nowrap">
            {PHONE_DISPLAY}
          </a>
          .
        </p>
      </div>
    </section>
  );
}
