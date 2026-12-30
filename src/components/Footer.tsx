import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Lockup } from "@/components/Logo";
import { PanelLink } from "@/components/PanelLink";
import { EMAIL_ADDRESS, HOURS, PHONE_DISPLAY, REGISTRATION_LINE, TEL_HREF } from "@/lib/business";

const COLUMNS = [
  {
    title: "Sell",
    links: [
      { label: "How selling works", href: "/sell" },
      { label: "Jewelry", href: "/sell-jewelry" },
      { label: "Coins", href: "/sell-coins" },
      { label: "Dental gold", href: "/sell-dental-gold" },
      { label: "Austin, Texas", href: "/austin" },
    ],
  },
  {
    title: "What it’s worth",
    links: [
      { label: "Gold calculator", href: "/gold-calculator" },
      { label: "Gold price today", href: "/gold-price" },
      { label: "14K calculator", href: "/calculators/14k" },
      { label: "Scrap gold", href: "/calculators/scrap" },
      { label: "Pawn shop comparison", href: "/calculators/pawn-comparison" },
    ],
  },
  {
    title: "Offramp",
    links: [
      { label: "Gold Ledger", href: "/ledger" },
      { label: "Journal", href: "/learn" },
      { label: "About", href: "/about" },
      { label: "Questions", href: "/faq" },
      { label: "Book a call", href: "/consult" },
    ],
  },
] as const;

const SISTERS = [
  { href: "https://goldbuyer.io", label: "Gold Buyer", note: "Compare gold buyers near you" },
  { href: "https://goldvsbitcoin.org", label: "Gold vs Bitcoin", note: "Neutral reading on both" },
] as const;

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-ink text-white [--seal:#E7C9A5]">
      <div className="wrap py-14 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr] lg:gap-20">
          <div>
            <Lockup textClass="text-[1.75rem]" />
            <p className="mt-6 max-w-[19ch] font-display text-[1.75rem] leading-[1.15]">Talk with a person about your gold.</p>
            <ul className="mt-7 space-y-1 text-base">
              <li>
                <a href={TEL_HREF} className="inline-flex min-h-11 items-center gap-3 hover:text-[#E7C9A5]">
                  <Icon name="phone" />
                  {PHONE_DISPLAY}
                </a>
              </li>
              <li>
                <a href={`mailto:${EMAIL_ADDRESS}`} className="inline-flex min-h-11 items-center gap-3 hover:text-[#E7C9A5]">
                  <Icon name="mail" />
                  {EMAIL_ADDRESS}
                </a>
              </li>
              <li>
                <PanelLink view="contact" href="/contact" className="inline-flex min-h-11 items-center gap-3 hover:text-[#E7C9A5]">
                  <Icon name="text" />
                  Send a note or a photo
                </PanelLink>
              </li>
            </ul>
            <address className="mt-5 text-[15px] not-italic leading-relaxed text-white/70">
              500 W 2nd St Ste 1900, Austin, TX 78701
              <br />
              By appointment. {HOURS}.
            </address>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="border-b border-white/20 pb-3 text-[13px] tracking-[0.06em] text-[#E7C9A5]">{col.title}</p>
                <ul className="mt-2">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="flex min-h-11 items-center text-[15px] text-white/85 hover:text-[#E7C9A5]">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-12 grid gap-x-10 border-t border-white/20 sm:grid-cols-2">
          {SISTERS.map((s) => (
            <a key={s.href} href={s.href} className="group flex min-h-[76px] items-center justify-between gap-4 border-b border-white/20 py-4 hover:text-[#E7C9A5]">
              <span>
                <span className="block font-display text-xl">{s.label}</span>
                <span className="block text-sm text-white/70">{s.note}</span>
              </span>
              <Icon name="up" />
            </a>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4 text-sm leading-relaxed text-white/70 md:flex-row md:items-start md:justify-between">
          <p className="max-w-[64ch]">
            &copy; {year} Offramp, which also publishes Gold Buyer and Gold vs Bitcoin. {REGISTRATION_LINE ? `${REGISTRATION_LINE} ` : ""}
            Online estimates show gold content before fees. They&rsquo;re not offers or insurance appraisals.
          </p>
          <p className="flex gap-6">
            <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-[#E7C9A5] md:min-h-0">Privacy</Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-[#E7C9A5] md:min-h-0">Terms</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
