import Link from "next/link";
import { Wordmark } from "@/components/Logo";

const PHONE_DISPLAY = "(512) 983-5997";
const PHONE_HREF = `tel:${process.env.NEXT_PUBLIC_PHONE ?? "+15129835997"}`;

const LINK_COLUMNS = [
  {
    title: "Sell",
    links: [
      { label: "Sell gold", href: "/sell" },
      { label: "Sell jewelry", href: "/sell-jewelry" },
      { label: "Sell coins", href: "/sell-coins" },
      { label: "Sell dental gold", href: "/sell-dental-gold" },
      { label: "How it works", href: "/how-it-works" },
    ],
  },
  {
    title: "What it's worth",
    links: [
      { label: "Gold calculator", href: "/gold-calculator" },
      { label: "Gold price today", href: "/gold-price" },
      { label: "14k calculator", href: "/calculators/14k" },
      { label: "Scrap gold calculator", href: "/calculators/scrap" },
      { label: "Pawn shop comparison", href: "/calculators/pawn-comparison" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Learn hub", href: "/learn" },
      { label: "Ask Offramp", href: "/ask" },
      { label: "Where to sell gold", href: "/blog/best-place-to-sell-gold" },
      { label: "Bitcoin vs gold", href: "/guide/bitcoin-vs-gold" },
      { label: "Gold to bitcoin", href: "/gold-to-bitcoin" },
      { label: "Gold ledger (beta)", href: "/family-vault" },
      { label: "Austin drop-off", href: "/austin" },
      { label: "Free gold consult", href: "/consult" },
    ],
  },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-paper">
      {/* Extra room at the bottom so the corner button never sits on the last line. */}
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* NAP block */}
          <div>
            <p>
              <Wordmark className="text-xl" />
            </p>
            <p className="mt-3 max-w-xs font-body text-base leading-relaxed text-ink-2">
              The family way to know, keep, and sell your gold.
            </p>
            <address className="mt-5 space-y-1 font-body text-[15px] not-italic leading-relaxed text-ink-2">
              <p>500 W 2nd St Ste 1900</p>
              <p>Austin, TX 78701</p>
              <p className="pt-1">
                <a href={PHONE_HREF} className="font-semibold text-ink underline decoration-line-2 underline-offset-4">
                  {PHONE_DISPLAY}
                </a>
              </p>
              <p>Mon-Fri 9:00-5:00 CT · by appointment</p>
              <p>
                <a href="mailto:hello@offrampgold.com" className="font-semibold text-ink underline decoration-line-2 underline-offset-4">
                  hello@offrampgold.com
                </a>
              </p>
            </address>
          </div>

          {LINK_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="eyebrow">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="font-body text-[15px] text-ink-2 transition-colors hover:text-ink hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Hairline + bottom row */}
        <div className="mt-12 border-t border-line pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-body text-sm leading-relaxed text-ink-2">
                © {year} Offramp. Texas precious-metals dealer registration in progress.{" "}
                <br className="hidden sm:block" />
                Estimates are informational, not insurance appraisals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/privacy" className="font-body text-sm text-ink-2 hover:text-ink hover:underline">
                Privacy
              </Link>
              <Link href="/terms" className="font-body text-sm text-ink-2 hover:text-ink hover:underline">
                Terms
              </Link>
              <span className="hidden h-3 w-px bg-line-2 sm:block" aria-hidden="true" />
              <a
                href="https://goldvsbitcoin.org"
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-sm text-ink-2 hover:text-ink hover:underline"
              >
                goldvsbitcoin.org
              </a>
              <a
                href="https://goldbuyer.io"
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-sm text-ink-2 hover:text-ink hover:underline"
              >
                goldbuyer.io
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
