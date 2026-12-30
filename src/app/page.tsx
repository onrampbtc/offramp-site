import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HeroIntake } from "@/components/HeroIntake";
import { Icon } from "@/components/Icon";
import { LiveStrip } from "@/components/LiveStrip";
import { PanelLink } from "@/components/PanelLink";
import { GRAMS_PER_OZ, PURITY } from "@/lib/ask";
import { BUYING_OPEN, HOURS, PHONE_DISPLAY, TEL_HREF } from "@/lib/business";
import { getPriceSeed } from "@/lib/price-seed";

export const metadata: Metadata = {
  title: { absolute: "What’s Your Gold Worth? | Offramp, Austin, Texas" },
  description:
    "Find what the gold in a piece is worth from its karat stamp and weight, then talk with a real person in Austin, Texas. No account needed.",
  alternates: { canonical: "https://offrampgold.com" },
};

/*
  Home, in the Estate look. The first screen does one job: start an estimate
  from the stamp. Below it: the three things people come for, how a price is
  made, the Gold Ledger, a person in Austin, and three guides.
  Nothing here is proof the business doesn't have yet: no reviews, no payout
  figures, no customer counts.
*/

const TASKS = [
  { title: "Sell gold", body: "Go through a piece, an offer or an estate with a person.", href: "/sell" },
  { title: "What it’s worth", body: "Work out the gold content of a single piece.", href: "/ask", view: "value" as const },
  { title: "Gold Ledger", body: "Keep every piece in one place and follow its value.", href: "/ledger" },
];

const PRICE_PARTS = [
  { title: "Weight", body: "Grams of metal, without stones or clasps that aren’t gold. Ask to see the scale." },
  { title: "Karat", body: "The share that is gold. 14K is 14 parts in 24, or 58.3 percent." },
  { title: "The gold price", body: "The market price per troy ounce on the day, divided by 31.1035 for a gram." },
  { title: "The buyer’s share", body: "Testing, refining and margin come out. Ask any buyer what percent of melt they pay." },
];

const SAMPLE = [
  { name: "Wedding band", spec: "14K, 4.1 g", karat: "14k", grams: 4.1 },
  { name: "Charm bracelet", spec: "10K, 22.6 g", karat: "10k", grams: 22.6 },
  { name: "Curb chain", spec: "18K, 31.4 g", karat: "18k", grams: 31.4 },
] as const;

const STORIES = [
  { href: "/worth/14k-gold-chain", title: "What is a 14K gold chain worth?", image: "ring", alt: "A plain gold band on a fine chain above dark still water" },
  { href: "/guide/sell-inherited-gold", title: "Before you sell inherited gold", image: "hands", alt: "Two hands resting together, one wearing a thin gold ring" },
  { href: "/learn/comparing-gold-offers", title: "How to read a gold offer", image: "bench", alt: "Hands working gold wire at a jeweler’s bench" },
];

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const cents = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default async function HomePage() {
  const seed = await getPriceSeed();
  const perGram = seed ? seed.goldPerOz / GRAMS_PER_OZ : null;
  const pieces = SAMPLE.map((p) => ({ ...p, value: perGram ? perGram * PURITY[p.karat] * p.grams : null }));
  const total = perGram ? pieces.reduce((t, p) => t + (p.value ?? 0), 0) : null;
  const asOf = seed ? new Date(seed.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" }) : null;

  return (
    <>
      {/* First screen: one dark room, edge to edge, with the header inside it */}
      <section className="on-dark relative -mt-[68px] overflow-hidden bg-night pt-[68px] text-white lg:-mt-[88px] lg:pt-[88px]">
        <div className="relative h-[clamp(120px,24svh,230px)] lg:hidden">
          <Image src="/photos/estate/chain-wide.jpg" alt="A gold curb chain against black" fill priority sizes="(min-width: 1024px) 1px, 100vw" className="object-cover object-right [mask-image:linear-gradient(to_left,black_70%,transparent)]" />
        </div>
        <div className="pointer-events-none absolute bottom-0 right-0 top-[88px] hidden w-[54%] [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,transparent,black_16%),linear-gradient(to_right,transparent,black_18%)] lg:block">
          <Image src="/photos/estate/chain-tall.jpg" alt="A gold curb chain against black" fill priority sizes="(min-width: 1024px) 54vw, 1px" className="object-cover object-[50%_60%]" />
        </div>
        <div className="wrap relative pb-10 pt-4 lg:flex lg:min-h-[clamp(600px,calc(100svh-150px),820px)] lg:items-center lg:py-14">
          <div>
            <p className="eyebrow !text-gilt">{BUYING_OPEN ? "Gold buyer" : "Gold estimates"}&ensp;/&ensp;Austin, Texas</p>
            <h1 className="mt-3 text-[clamp(42px,13vw,64px)] text-white lg:mt-6 lg:text-[clamp(68px,6.4vw,104px)]">
              What&rsquo;s your
              <br />
              gold <em className="text-gilt">worth?</em>
            </h1>
            <p className="mt-3 text-base text-white/75 lg:mt-6 lg:text-lg">Estimate one piece. No account needed.</p>
            <HeroIntake />
          </div>
        </div>
      </section>

      {/* The three things people come for */}
      <section aria-label="Start here" className="border-b border-line">
        <div className="wrap grid lg:grid-cols-3">
          {TASKS.map((t, i) => {
            const cls = `group flex items-start justify-between gap-6 border-line py-7 lg:py-11 ${i ? "border-t lg:border-l lg:border-t-0 lg:pl-9" : ""} ${i < 2 ? "lg:pr-9" : ""}`;
            const inner = (
              <>
                <span>
                  <span className="block font-display text-[28px] leading-tight text-ink group-hover:text-oxblood lg:text-[32px]">{t.title}</span>
                  <span className="mt-2 block max-w-[30ch] text-base leading-relaxed text-ink-2">{t.body}</span>
                </span>
                <Icon name="arrow" className="mt-2 text-ink group-hover:text-oxblood" />
              </>
            );
            return t.view ? (
              <PanelLink key={t.title} view={t.view} href={t.href} className={cls}>{inner}</PanelLink>
            ) : (
              <Link key={t.title} href={t.href} className={cls}>{inner}</Link>
            );
          })}
        </div>
      </section>

      {/* How a price is made */}
      <section className="wrap py-16 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="eyebrow">How a price is made</p>
            <h2 className="mt-5 max-w-[19ch] text-[36px] text-ink lg:text-[56px]">Four things set the price. Ask to see all four.</h2>
          </div>
          <PanelLink view="contact" href="/contact" className="line">
            Ask a person
            <Icon name="arrow" />
          </PanelLink>
        </div>
        <dl className="mt-10 grid border-t border-line sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {PRICE_PARTS.map((p, i) => (
            <div
              key={p.title}
              className={`border-b border-line py-7 sm:px-7 lg:border-b-0 lg:pb-2 ${i % 2 === 0 ? "sm:pl-0" : "sm:border-l"} ${i === 0 ? "" : "lg:border-l lg:!pl-7"} ${i === 3 ? "lg:pr-0" : ""}`}
            >
              <dt className="font-display text-[26px] leading-tight text-ink lg:text-[30px]">{p.title}</dt>
              <dd className="mt-3 text-base leading-relaxed text-ink-2">{p.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">
          An online estimate covers the first three and stops there. It shows gold content before fees. It isn&rsquo;t an offer, and stones,
          craftsmanship and collector value are separate.
        </p>
      </section>

      <div className="border-t border-line">
        <LiveStrip />
      </div>

      {/* Gold Ledger */}
      <section className="wrap grid items-center gap-10 py-16 lg:grid-cols-[1fr_1.15fr] lg:gap-20 lg:py-28">
        <div>
          <p className="eyebrow">Gold Ledger</p>
          <h2 className="mt-5 text-[40px] text-ink lg:text-[64px]">
            Every piece,
            <br />
            in one place.
          </h2>
          <p className="lead mt-6">
            List a ring, a chain or a whole estate by karat and weight. The ledger keeps the record and shows how the gold in it changes with the
            price. It&rsquo;s free, and nothing in it is for sale until you say so.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href="/ledger" className="btn btn-primary">
              Open Gold Ledger
              <Icon name="arrow" />
            </Link>
            <Link href="/ledger#sign-in" className="line">Sign in</Link>
          </div>
        </div>
        <figure className="on-dark bg-ink text-white">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src="/photos/estate/coins.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_64%]" />
          </div>
          <div className="px-6 pb-7 pt-6 sm:px-9 sm:pb-9">
            <p className="flex items-center justify-between gap-4 text-[13px] text-[#E7C9A5]">
              <span>Sample collection, 3 pieces</span>
              <span>Example only</span>
            </p>
            <p className="mt-2 font-display text-[44px] leading-none tabular-nums sm:text-[54px]">{total ? usd(total) : "Price loading"}</p>
            <ul className="mt-6 border-t border-white/20">
              {pieces.map((p) => (
                <li key={p.name} className="flex items-baseline justify-between gap-4 border-b border-white/20 py-3.5 text-base">
                  <span>
                    {p.name} <span className="ml-2 text-sm text-white/65">{p.spec}</span>
                  </span>
                  <span className="tabular-nums">{p.value ? usd(p.value) : ""}</span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-4 text-sm leading-relaxed text-white/65">
              {seed && asOf ? `Gold content at ${cents(seed.goldPerOz)} per troy ounce, ${asOf}. ` : ""}A buyer pays a share of this.
            </figcaption>
          </div>
        </figure>
      </section>

      {/* A person in Austin */}
      <section className="bg-soft">
        <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:py-28">
          <div className="relative aspect-[3/2] overflow-hidden rounded-[2px]">
            <Image src="/photos/estate/office.jpg" alt="A glass meeting room above downtown Austin at the building where Offramp meets by appointment" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div>
            <p className="eyebrow">By appointment in Austin</p>
            <h2 className="mt-5 text-[40px] text-ink lg:text-[60px]">Talk with real specialists.</h2>
            <p className="lead mt-6">
              Have the piece, the paperwork or a quote you already have in front of you. We&rsquo;ll go through the weight, the mark and the offer,
              one item at a time.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <PanelLink view="contact" href="/contact" className="btn btn-primary">
                <Icon name="text" />
                Talk with a live person
              </PanelLink>
              <a href={TEL_HREF} className="line">
                <Icon name="phone" />
                {PHONE_DISPLAY}
              </a>
            </div>
            <p className="mt-5 text-[15px] text-ink-2">{HOURS}. Calling, asking and deciding not to sell are all free.</p>
          </div>
        </div>
      </section>

      {/* Journal */}
      <section className="wrap py-16 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Journal</p>
            <h2 className="mt-5 text-[40px] text-ink lg:text-[60px]">Before you sell</h2>
          </div>
          <Link href="/learn" className="line">
            All guides
            <Icon name="arrow" />
          </Link>
        </div>
        <div className="mt-10 grid gap-x-8 gap-y-11 md:grid-cols-3 lg:mt-14">
          {STORIES.map((s) => (
            <Link key={s.href} href={s.href} className="group block">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-[2px] bg-black">
                <Image src={`/photos/estate/${s.image}.jpg`} alt={s.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </span>
              <span className="mt-5 block font-display text-[26px] leading-[1.15] text-ink group-hover:text-oxblood">{s.title}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
