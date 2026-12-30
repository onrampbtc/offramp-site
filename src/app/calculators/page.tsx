import Link from "next/link";
import { A, P, PageFrame, Section, Worked } from "@/components/Article";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const DESCRIPTION =
  "Free calculators for gold jewelry, scrap, dental gold and silver. Enter the weight and karat, and see the value of the metal with the price and date used.";
export const metadata = pageMeta("/calculators", "Gold and Silver Calculators: What Is It Worth?", DESCRIPTION);

const TOOLS = [
  { href: "/gold-calculator", title: "Gold calculator", body: "Every karat in one place, with a link you can share." },
  { href: "/calculators/14k", title: "14K gold", body: "Wedding bands, chains and most American jewelry." },
  { href: "/calculators/10k", title: "10K gold", body: "Class rings and lighter chains." },
  { href: "/calculators/18k", title: "18K gold", body: "European and fine jewelry, watch cases." },
  { href: "/calculators/scrap", title: "Scrap gold", body: "Broken and mixed pieces, and how to sort them first." },
  { href: "/calculators/dental", title: "Dental gold", body: "Crowns and bridges, shown as a range because nobody stamps them." },
  { href: "/calculators/pawn-comparison", title: "Check an offer", body: "See what share of the gold a buyer is offering you." },
  { href: "/calculators/silver", title: "Silver", body: "Sterling, coin and fine silver by weight." },
  { href: "/calculators/junk-silver", title: "Old US silver coins", body: "Dimes, quarters, halves and dollars from before 1965." },
];

export default async function CalculatorsPage() {
  const price = await getPriceBasis();
  return (
    <PageFrame
      path="/calculators"
      crumb="Calculators"
      eyebrow="What it's worth"
      title="Gold and silver calculators"
      description={DESCRIPTION}
      article={false}
      next={false}
      answer="Pick the one that matches what you have. Each shows the value of the metal in your piece, the price it used and the date of that price. None of them is an offer. A buyer pays less than the full amount."
      sources={[SOURCES.nist]}
    >
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="rounded-xl border border-line bg-raise p-6 transition-colors hover:border-ink"
          >
            <h2 className="font-display text-xl font-semibold text-ink">{t.title}</h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">{t.body}</p>
          </Link>
        ))}
      </div>

      <Section title="The math is the same on all of them">
        <P>
          Find the pure gold in the piece, turn it into troy ounces, and multiply by the price of a troy ounce. The karat is
          a fraction out of 24, so 14K is 14/24.
        </P>
        {price && (
          <Worked
            title="22 grams of 14K gold"
            lines={[
              ["22 g × 14/24", `${((22 * 14) / 24).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}`, `${((22 * 14) / 24 / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(price.melt(22, 14))} of gold`],
            ]}
            note={`${price.line} Gold content before fees, not an offer.`}
          />
        )}
        <P>
          Don&apos;t know the karat? <A href="/learn/gold-stamps">Read the stamp</A> or{" "}
          <A href="/ask">photograph it</A>. Got a specific piece in mind? See what&apos;s in{" "}
          <A href="/worth/14k-gold-chain">a 14K chain</A>, <A href="/worth/class-ring">a class ring</A>,{" "}
          <A href="/worth/gold-coins">gold coins</A> or <A href="/worth/18k-bracelet-or-watch">an 18K bracelet or watch</A>.
        </P>
      </Section>
    </PageFrame>
  );
}
