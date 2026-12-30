import Link from "next/link";
import { BreadcrumbJsonLd, JsonLd } from "@/components/JsonLd";
import { SITE, pageMeta } from "@/lib/routes";

/*
  Content type: thesis hub · funnel stage: top.
  The education spine — every guide, tool, and evidence page in the
  portfolio, organized around the questions a first-time seller actually
  has. Grows into the full repository; no blog posts (spec hard law).
*/

const PATH = "/learn";
const TITLE = "Learn how selling gold works";

export const metadata = pageMeta(
  PATH,
  TITLE,
  "Plain answers for anyone thinking about selling gold: what the stamps mean, how a price is worked out, what your pieces are worth, and how to compare offers from any buyer."
);

type Item = { href: string; label: string; external?: boolean };

const SECTIONS: { label: string; title: string; body: string; links: Item[] }[] = [
  {
    label: "Start here",
    title: "Know what you have",
    body: "Read the stamp, weigh the piece, and learn which marks mean gold and which mean a thin layer of it.",
    links: [
      { href: "/learn/gold-stamps", label: "What do the stamps on gold jewelry mean?" },
      { href: "/ask", label: "Read a stamp from a photo" },
      { href: "/appraise", label: "Send a photo and ask a person" },
    ],
  },
  {
    label: "The math",
    title: "How gold is priced",
    body: "Weight, karat and the day's price give the gold content. Then a buyer takes a share. Here's how each part works.",
    links: [
      { href: "/learn/how-gold-is-priced", label: "How is gold priced when you sell it?" },
      { href: "/gold-calculator", label: "Gold calculator" },
      { href: "/gold-price", label: "Gold price today, by karat" },
      { href: "/prices/10k-gold-price-per-gram", label: "10K gold price per gram" },
      { href: "/prices/14k-gold-price-per-gram", label: "14K gold price per gram" },
      { href: "/prices/18k-gold-price-per-gram", label: "18K gold price per gram" },
    ],
  },
  {
    label: "By piece",
    title: "What is it worth?",
    body: "Worked examples for the pieces people ask about most, with the price and date behind every figure.",
    links: [
      { href: "/worth/14k-gold-chain", label: "A 14K gold chain" },
      { href: "/worth/class-ring", label: "A gold class ring" },
      { href: "/worth/gold-coins", label: "Gold coins" },
      { href: "/worth/18k-bracelet-or-watch", label: "An 18K bracelet or watch" },
      { href: "/calculators/dental", label: "Dental gold" },
      { href: "/calculators", label: "All calculators" },
    ],
  },
  {
    label: "Before you sell",
    title: "Compare offers from any buyer",
    body: "Turn every offer into one number, ask the same questions, and don't sell an heirloom by weight.",
    links: [
      { href: "/learn/comparing-gold-offers", label: "How do you compare offers for your gold?" },
      { href: "/calculators/pawn-comparison", label: "Is that offer fair? Check it" },
      { href: "/blog/best-place-to-sell-gold", label: "Where is the best place to sell gold?" },
      { href: "/guide/pawn-shop-gold-prices", label: "How much do pawn shops pay for gold?" },
      { href: "/how-it-works", label: "How does selling gold work?" },
    ],
  },
  {
    label: "Step by step",
    title: "Guides for what you're selling",
    body: "The order to do things in, and the mistakes that cost the most.",
    links: [
      { href: "/guide/sell-inherited-gold", label: "Inherited gold jewelry" },
      { href: "/guide/how-to-sell-gold-jewelry", label: "Gold jewelry" },
      { href: "/guide/how-to-sell-scrap-gold", label: "Scrap gold" },
      { href: "/blog/how-to-sell-gold-coins-online", label: "Gold coins online" },
      { href: "/sell-dental-gold", label: "Dental gold" },
    ],
  },
  {
    label: "Timing and the law",
    title: "Now, later, or not at all",
    body: "What today's price can and can't tell you, and what Texas changed about gold and silver.",
    links: [
      { href: "/learn/is-now-a-good-time-to-sell-gold", label: "Is now a good time to sell gold?" },
      { href: "/learn/texas-gold-legal-tender", label: "Is gold legal tender in Texas?" },
      { href: "https://goldvsbitcoin.org", label: "goldvsbitcoin.org, our sister site on gold as money", external: true },
    ],
  },
];

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Learn", url: "https://offrampgold.com/learn" },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: TITLE,
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: SECTIONS.flatMap((s) => s.links.filter((l) => !l.external)).map((l, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: l.label,
            url: `${SITE}${l.href}`,
          })),
        }}
      />

      <p className="eyebrow text-gold-400">Learn</p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Learn how selling gold works
      </h1>
      <p className="mt-5 max-w-2xl font-body text-lg leading-relaxed text-ink-2">
        Start with the stamp and the weight. From those you can work out what the gold is worth, and then judge any offer you
        get, ours included. The pages here give the short answer first and show their math.
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <section key={s.title} className="rounded-xl border border-line bg-raise p-7">
            <p className="eyebrow text-gold-400">{s.label}</p>
            <h2 className="mt-3 font-display text-2xl font-semibold text-ink">{s.title}</h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">{s.body}</p>
            <ul className="mt-5 space-y-2.5">
              {s.links.map((l) => (
                <li key={l.href}>
                  {l.external ? (
                    <a
                      href={l.href}
                      className="font-body text-sm font-medium text-gold-400 underline decoration-line-2 underline-offset-4 transition-colors hover:text-ink"
                    >
                      {l.label}
                    </a>
                  ) : (
                    <Link
                      href={l.href}
                      className="font-body text-sm font-medium text-gold-400 underline decoration-line-2 underline-offset-4 transition-colors hover:text-ink"
                    >
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-10 max-w-2xl font-body text-sm text-ink-3">
        Still stuck?{" "}
        <Link href="/consult" className="font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          Book a free 15 minute call
        </Link>{" "}
        with a person in Austin. You don&apos;t have to sell anything.
      </p>
    </div>
  );
}
