import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/worth/class-ring";
const TITLE = "How much is a gold class ring worth?";
const DESCRIPTION =
  "Most of a class ring's value is its gold, usually 10K, and the stone doesn't count. See the gold content by weight at 10K and 14K, with the stone taken off in a worked example.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const TOTAL = 15;
const STONE = 3;
const NET = TOTAL - STONE;
const WEIGHTS = [5, 8, 12, 15, 20, 25];

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "Is my class ring real gold?",
      answer:
        "Look inside the band. 10K, 417, 14K or 585 means it's karat gold. 925 or STERLING means silver. If you see only a brand name, or nothing at all, it may be steel or another alloy, so have it tested before you count on it.",
    },
    {
      question: "Is the stone worth anything?",
      answer:
        "Usually very little. Most class rings carry man-made stones in the school color. Buyers leave the stone out of the gold weight. If yours has a diamond or was made to order, ask a jeweler.",
    },
    {
      question: "Does the engraving lower the value?",
      answer:
        "Not for the gold. Names, dates and school crests make a ring harder to resell as a ring, but they don't change how much gold is in it.",
    },
    {
      question: "I found someone else's class ring. What should I do?",
      answer:
        "Try to return it first. The school, the year and the initials are usually enough for an alumni office to find the owner. It isn't yours to sell until you've made that effort, and local law may set rules for found property.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Class ring"
      parent={{ name: "Calculators", path: "/calculators" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        price ? (
          <>
            A {TOTAL} gram 10K class ring with a {STONE} gram stone holds about {usd(price.melt(NET, 10), 0)} of gold, with
            gold at {usd(price.spot)} a troy ounce on {price.date}. The same ring in 14K holds about{" "}
            {usd(price.melt(NET, 14), 0)}. The stone rarely adds anything. That&apos;s the gold before fees, and a buyer pays
            less.
          </>
        ) : (
          <>
            A class ring is worth the gold in it, usually 10K, after you take off the weight of the stone. A buyer pays less
            than that figure.
          </>
        )
      }
      faqs={faqs}
      sources={[SOURCES.ftcGold, SOURCES.nist, SOURCES.bbb]}
      related={[
        { href: "/calculators/10k", label: "10K gold calculator" },
        { href: "/prices/10k-gold-price-per-gram", label: "10K price per gram" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/guide/sell-inherited-gold", label: "Selling inherited gold" },
      ]}
    >
      <Section title="Take the stone off first">
        <P>
          A big men&apos;s class ring feels like a lot of gold. Part of what you feel is glass or man-made stone. This is the
          step people miss, and it&apos;s why an offer can seem low when the math is right.
        </P>
        {price && (
          <Worked
            title={`A ${TOTAL} gram ring stamped 10K`}
            lines={[
              ["Weight on the scale", `${TOTAL} g`],
              ["Less the stone (our guess for this example)", `${STONE} g`],
              [`${NET} g × 10/24`, `${((NET * 10) / 24).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}`, `${((NET * 10) / 24 / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(price.melt(NET, 10))} of gold`],
            ]}
            note={`Leave the stone in and you'd expect ${usd(price.melt(TOTAL, 10))}, which is ${usd(price.melt(STONE, 10))} too much. ${price.line}`}
          />
        )}
        <P>
          You don&apos;t need to pry the stone out. A jeweler can estimate its weight from its size, or remove it in front of
          you. Ask how much the buyer is taking off for it.
        </P>
      </Section>

      {price && (
        <Section title="Gold content by weight, stone already off">
          <Table
            head={["Metal weight", "10K", "14K"]}
            rows={WEIGHTS.map((w) => [`${w} g`, usd(price.melt(w, 10)), usd(price.melt(w, 14))])}
            caption={`${price.line} Before fees, not an offer.`}
          />
        </Section>
      )}

      <Section title="What the marks inside the band tell you">
        <Bullets
          items={[
            <>
              <B>10K or 417.</B> Just under 42% gold. This is the most common mark on class rings.
            </>,
            <>
              <B>14K or 585.</B> A little over 58% gold, so the same weight is worth 40% more than 10K.
            </>,
            <>
              <B>925 or STERLING.</B> Silver, sometimes with a gold wash.
            </>,
            <>
              <B>A brand name and no number.</B> Ring makers sell alloys that look like white gold and hold none. No karat
              mark means you should assume nothing until it&apos;s tested.
            </>,
            <>
              <B>GP, GEP or HGE.</B> Gold plate. <A href="/learn/gold-stamps">All the marks are here</A>.
            </>,
          ]}
        />
      </Section>

      <Section title="Before you sell it">
        <P>
          Ask the family first. A class ring is one of the few pieces that tells you exactly whose it was, and it&apos;s often
          the one someone wishes they&apos;d kept. The school may want an old one for its archive too.
        </P>
        <P>
          Rings from military academies, championship teams and very old schools can interest collectors. Search for the
          school and year before you sell by weight. If there&apos;s no interest, it&apos;s gold, and the way to get a good
          price is to <A href="/learn/comparing-gold-offers">compare offers</A> with the stone-free weight in your hand.
        </P>
      </Section>
    </PageFrame>
  );
}
