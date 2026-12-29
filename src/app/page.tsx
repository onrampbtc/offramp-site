import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LiveStrip } from "@/components/LiveStrip";
import { AskLaunch } from "@/components/AskLaunch";
import { WhoRows } from "@/components/WhoRows";

export const metadata: Metadata = {
  alternates: { canonical: "https://offrampgold.com" },
};

/*
  Homepage, house design system: deep hero band, light price strip, white
  cards with 1px lines, one closing deep band.
  Omitted until real data exists (no fabricated proof): the payout ticker
  (needs 5 or more real payouts) and any review line.
*/

// The sample ledger is arithmetic, like the real one: price per gram of pure
// gold, times purity, times weight. One sample price keeps every row and the
// total consistent with each other.
const SAMPLE_SPOT = 3579; // dollars per troy ounce
const SAMPLE_PIECES = [
  { name: "Grandma's wedding band", detail: "14K · 4.1 g", purity: 14 / 24, grams: 4.1 },
  { name: "Dad's Krugerrand", detail: "1 oz gold coin", purity: 1, grams: 31.1035 },
  { name: "The charm bracelet", detail: "10K · 22.6 g", purity: 10 / 24, grams: 22.6 },
] as const;
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const VAULT_PREVIEW_ITEMS = SAMPLE_PIECES.map((p) => ({
  name: p.name,
  detail: p.detail,
  value: (SAMPLE_SPOT / 31.1035) * p.purity * p.grams,
}));
const SAMPLE_TOTAL = VAULT_PREVIEW_ITEMS.reduce((t, p) => t + p.value, 0);

const STEPS = [
  {
    n: "1",
    title: "Photograph your gold",
    body: "Our AI reads the hallmark and gives you an honest range in about a minute. No account needed.",
    href: "/ask",
    link: "See what it's worth",
  },
  {
    n: "2",
    title: "Free insured kit, or drop off in Austin",
    body: "FedEx kit with $25,000 insurance, or a by-appointment visit downtown.",
    href: "/get-kit",
    link: "Request a kit",
  },
  {
    n: "3",
    title: "Watch the assay, get paid your way",
    body: "Every final price comes from a recorded assay. Wired to your bank within 48 hours of yes.",
    href: "/how-it-works",
    link: "How it works",
  },
] as const;

const COMPARISON_ROWS = [
  { label: "Share of gold value paid", pawn: "20–55% of melt", offramp: "80–90% of melt" },
  { label: "Price basis", pawn: "Verbal estimate", offramp: "An assay you can watch" },
  { label: "Pressure", pawn: "Decide on the spot", offramp: "48h price lock, decide at home" },
  { label: "Shipping", pawn: "You drive there", offramp: "Free insured kit, $25k coverage" },
  { label: "If you decline", pawn: "Awkward walk out", offramp: "Free return shipping" },
  { label: "Payment", pawn: "Cash only", offramp: "Wire to your bank, within 48 hours" },
] as const;

export default function HomePage() {
  return (
    <>
      {/* ============ HERO (deep band) ============ */}
      <section className="bg-panel text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-8 lg:py-20">
          <div>
            <p className="eyebrow text-white/80">Gold buyer in Austin, Texas</p>
            <h1 className="mt-5 max-w-[15ch] text-[2.5rem] text-white sm:text-6xl">
              Sell your gold for what it&rsquo;s actually worth.
            </h1>
            <div className="rule mt-6" />
            <p className="max-w-[44ch] font-body text-lg leading-relaxed text-white/85 sm:text-xl">
              An honest range in about a minute, no account needed. Then a free
              insured kit or an Austin appointment, an assay you can watch, and
              payment by wire or bitcoin, with no obligation at any step.
            </p>
            <div className="mt-8">
              <AskLaunch tone="dark" />
            </div>
          </div>

          {/* Hero photograph */}
          <div className="relative aspect-[5/4] overflow-hidden rounded-2xl ring-1 ring-white/15 lg:aspect-[5/5.4]">
            <Image
              src="/photos/hands-heirloom-ring-passing.jpg"
              alt="Two hands resting together over dark stone, one wearing a fine gold ring"
              fill
              priority
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover object-[50%_62%]"
            />
          </div>
        </div>
      </section>

      {/* ============ PRICE STRIP (light) ============ */}
      <LiveStrip />

      {/* ============ HOW IT WORKS ============ */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-3 text-3xl text-ink sm:text-4xl">From drawer to paid, in three steps</h2>
        <div className="rule" />
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="flex flex-col rounded-xl border border-line bg-paper p-6">
              <p className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 font-body text-base font-semibold text-brand-700">
                {s.n}
              </p>
              <h3 className="mt-4 text-xl leading-snug text-ink">{s.title}</h3>
              <p className="mt-2 flex-1 font-body text-base leading-relaxed text-ink-2">{s.body}</p>
              <Link href={s.href} className="link mt-4 self-start text-base">
                {s.link}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ============ WHO YOU ARE DEALING WITH ============ */}
      <section className="border-y border-line bg-wash">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-20">
          <div>
            <p className="eyebrow">Who you are dealing with</p>
            <h2 className="mt-3 text-3xl text-ink sm:text-4xl">
              A new business, run by a person you can call
            </h2>
            <div className="rule" />
            <p className="lead">
              Offramp is new. It has no customer reviews yet, so this page does
              not show any. Here is what is true today.
            </p>
          </div>
          <WhoRows />
        </div>
      </section>

      {/* ============ PAWN SHOP OR OFFRAMP ============ */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <p className="eyebrow">Compare</p>
        <h2 className="mt-3 text-3xl text-ink sm:text-4xl">Pawn shop or Offramp</h2>
        <div className="rule" />
        <p className="lead">
          Pawn shops price for people who need money today. We price for families
          deciding what an heirloom is worth.
        </p>
        {/* Phones: one block per row, so neither column is cut off. */}
        <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-paper sm:hidden">
          {COMPARISON_ROWS.map((row) => (
            <div key={row.label} className="px-5 py-4">
              <dt className="label-caps">{row.label}</dt>
              <dd className="mt-2 font-body text-base text-brand-950">
                <span className="font-semibold">Offramp:</span> {row.offramp}
              </dd>
              <dd className="mt-1 font-body text-base text-ink-2">
                <span className="font-semibold">Pawn shop:</span> {row.pawn}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 hidden overflow-hidden rounded-xl border border-line bg-paper sm:block">
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Term</span>
                </th>
                <th scope="col">Pawn shop</th>
                <th scope="col">Offramp</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>{row.pawn}</td>
                  <td className="font-semibold text-brand-950">{row.offramp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6">
          <Link href="/calculators/pawn-comparison" className="link text-base">
            Run the numbers on your own gold
          </Link>
        </div>
      </section>

      {/* ============ THE GOLD LEDGER ============ */}
      <section className="border-t border-line bg-wash">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-8 lg:py-20">
          <div>
            <p className="eyebrow">The gold ledger &middot; beta</p>
            <h2 className="mt-3 text-3xl text-ink sm:text-4xl">
              Value it once. Watch it until you&rsquo;re ready.
            </h2>
            <div className="rule" />
            <p className="lead">
              The inheritance, the pieces from another chapter, the jewelry you
              never wear: photograph it once and every piece gets an honest,
              tech-enabled valuation, tracked live against the gold price. Sell
              in one step whenever you&rsquo;re ready. And if the pieces belong
              to more than one of you, invite your family to see the same numbers.
            </p>
            <Link href="/ledger" className="btn btn-primary mt-7 w-full sm:w-auto">
              Open your ledger
            </Link>
          </div>

          {/* Ledger preview card (a marked sample, not a customer) */}
          <div className="rounded-xl border border-line bg-paper p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-display text-xl font-bold text-ink">
                  Maya&rsquo;s ledger
                  <span className="pill">Sample</span>
                </p>
                <p className="mt-1 font-body text-sm text-ink-2">3 pieces · shared with 3 family members</p>
              </div>
              <div className="flex -space-x-2" aria-hidden="true">
                {["M", "S", "R", "L"].map((i) => (
                  <span
                    key={i}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-paper bg-brand-50 font-body text-[13px] font-semibold text-brand-700"
                  >
                    {i}
                  </span>
                ))}
              </div>
            </div>

            <ul className="mt-5 border-t-[1.5px] border-brand-950">
              {VAULT_PREVIEW_ITEMS.map((item) => (
                <li key={item.name} className="flex items-baseline justify-between gap-3 border-b border-line py-3.5">
                  <div className="min-w-0">
                    <p className="font-body text-base font-semibold text-brand-950">{item.name}</p>
                    <p className="font-body text-sm tabular-nums text-ink-2">{item.detail}</p>
                  </div>
                  <span className="font-body text-base tabular-nums text-ink">{usd(item.value)}</span>
                </li>
              ))}
            </ul>

            <div className="flex items-baseline justify-between pt-4">
              <span className="font-body text-base font-semibold text-brand-950">Gold content, total</span>
              <span className="font-body text-2xl font-semibold tabular-nums text-brand-950">{usd(SAMPLE_TOTAL)}</span>
            </div>
            <p className="mt-3 font-body text-sm text-ink-2">
              A made-up example. The gold in each piece at {usd(SAMPLE_SPOT)} an ounce. A buyer pays a share of this.
            </p>
          </div>
        </div>
      </section>

      {/* ============ CLOSING BAND (deep): how you get paid ============ */}
      <section className="bg-panel text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <h2 className="max-w-[20ch] text-3xl text-white sm:text-4xl">
                Get paid by wire or in bitcoin. You choose.
              </h2>
              <div className="rule" />
              <p className="max-w-[52ch] font-body text-lg leading-relaxed text-white/85">
                When you accept an offer, pick a wire to your bank or bitcoin.
                If you decline, your gold comes back to you with free return shipping.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/ask" className="btn btn-light w-full sm:w-auto">
                  See what it&rsquo;s worth
                </Link>
                <Link href="/gold-to-bitcoin" className="btn btn-ghost-light w-full sm:w-auto">
                  Gold to bitcoin
                </Link>
              </div>
            </div>
            <div className="relative hidden aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-white/15 lg:block">
              <Image
                src="/photos/gold-coin-warm-light.jpg"
                alt="A gold coin standing on edge in a blade of warm light"
                fill
                sizes="(min-width: 1024px) 38vw, 0px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
