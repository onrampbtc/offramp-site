import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GRAMS_PER_DWT, GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/learn/how-gold-is-priced";
const TITLE = "How is gold priced when you sell it?";
const DESCRIPTION =
  "Weight times karat times the market price gives the gold content. Then testing, refining and the buyer's margin come off. How each step works, with the math shown.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const G = 10;

export default async function Page() {
  const price = await getPriceBasis();
  const content = price ? price.melt(G, 14) : 0;
  const faqs: Faq[] = [
    {
      question: "What is melt value?",
      answer:
        "The value of the pure gold in a piece at the day's market price, before anyone takes a cut. We call it gold content. It's the top of the range for a plain piece sold as metal, and the number every offer should be measured against.",
    },
    {
      question: "What is the spot price of gold?",
      answer:
        "The market price for a troy ounce of pure gold for delivery now. It moves through the trading day. Two buyers can both say they use spot and mean different sources and different times, so ask which.",
    },
    {
      question: "Why does a jeweler charge more for gold than a buyer pays?",
      answer:
        "A new ring's price covers design, labor, the store and a profit. When you sell, most of that is gone and what's left is the metal. That's why a receipt from years ago doesn't tell you what a piece is worth today.",
    },
    {
      question: "Do all buyers take the same share?",
      answer:
        "No, and they don't have to tell you what it is unless you ask. Work out the gold content yourself, divide the offer by it, and you'll know the share.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="How gold is priced"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          A buyer weighs your gold, tests how pure it is, and multiplies by the day&apos;s market price. That gives the gold
          content. Then they take off testing, refining and their margin, and offer you what&apos;s left. The first part is
          arithmetic you can check. The second part is the buyer&apos;s choice.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.lbma, SOURCES.nist, SOURCES.bbb]}
      related={[
        { href: "/gold-price", label: "Gold price today" },
        { href: "/gold-calculator", label: "Gold calculator" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
      ]}
    >
      <Section title="Step 1: the market price">
        <P>
          Gold is quoted in dollars per troy ounce of pure metal. The best-known benchmark is the LBMA Gold Price, set by an
          electronic auction that an independent company runs. Between auctions, gold keeps trading, so screens and websites
          show slightly different numbers at any moment.
        </P>
        <P>
          The price on this site comes from a token that stands for one troy ounce of gold, as quoted by CoinGecko, or from
          our saved daily reading if that isn&apos;t available. It can sit a little above or below a dealer&apos;s screen. We
          always show the figure and the date so you can check it.
        </P>
      </Section>

      <Section title="Step 2: how much pure gold you have">
        <P>
          Weight and purity. A troy ounce is {GRAMS_PER_TROY_OZ} grams, which is heavier than the ounce on a kitchen scale.
          Karat is parts out of 24.
        </P>
        {price && (
          <Worked
            title={`${G} grams of 14K`}
            lines={[
              [`${G} g × 14/24`, `${((G * 14) / 24).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}`, `${((G * 14) / 24 / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(content)} of gold`],
            ]}
            note={price.line}
          />
        )}
        <P>
          At home you&apos;ll use the stamp for purity. A buyer will test. They may rub the piece on a stone and use acid, or
          use a machine that reads the metal&apos;s surface. For a large or mixed lot they may melt it and test the bar. If the
          test disagrees with your stamp, ask to see it done again.
        </P>
      </Section>

      <Section title="Step 3: what comes off">
        <Bullets
          items={[
            <>
              <B>Testing and handling.</B> Someone has to sort, weigh and check each piece. That costs about the same for a
              thin ring as for a heavy bracelet, so small lots lose more of their value.
            </>,
            <>
              <B>Refining.</B> Your chain is an alloy. Turning it back into pure gold is a job that a refiner charges for, and
              a little metal is lost on the way.
            </>,
            <>
              <B>Price risk.</B> The buyer pays you today and sells later. If gold drops in between, they lose.
            </>,
            <>
              <B>Rent, staff and profit.</B> The part that differs most from one buyer to the next.
            </>,
          ]}
        />
        {price && (
          <>
            <P>
              Here&apos;s what different shares leave you with on that {G} gram piece. These are examples to show the math.
              We&apos;re not saying any buyer pays them.
            </P>
            <Table
              head={["Share of the gold content", "You receive", "Per gram"]}
              rows={[0.5, 0.6, 0.7, 0.8, 0.9].map((s) => [`${s * 100}%`, usd(content * s), usd((content * s) / G)])}
              caption={price.line}
            />
          </>
        )}
      </Section>

      <Section title="Where people get confused">
        <Bullets
          items={[
            <>
              <B>Grams and pennyweight.</B> A pennyweight (dwt) is 1/20 of a troy ounce, or {GRAMS_PER_DWT.toFixed(3)} grams.
              A price per dwt looks higher than the same price per gram.
            </>,
            <>
              <B>The price of pure gold, quoted for 14K.</B> &ldquo;We pay for gold at spot&rdquo; means nothing until you know
              the purity and the share.
            </>,
            <>
              <B>Fees after the offer.</B> A testing fee, a minimum or return postage can undo a good percentage.
            </>,
            <>
              <B>An appraisal for insurance.</B> That number is what it might cost to replace the piece at a store. It
              isn&apos;t what someone will pay you for it.
            </>,
          ]}
        />
        <P>
          Now you can judge an offer. <A href="/learn/comparing-gold-offers">Here&apos;s how to compare two of them</A>.
        </P>
      </Section>
    </PageFrame>
  );
}
