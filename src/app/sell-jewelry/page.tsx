import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/sell-jewelry";
const TITLE = "Which gold jewelry should you sell as gold?";
const DESCRIPTION =
  "Broken chains, single earrings and plain bands are usually worth their gold. Signed, antique and stone-set pieces may be worth more whole. How to tell, with the gold value of common pieces.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const PIECES = [
  { name: "Thin 14K wedding band", grams: 2.5, karat: 14 },
  { name: "Pair of small 14K hoops", grams: 2, karat: 14 },
  { name: "10K signet ring", grams: 7, karat: 10 },
  { name: "14K rope chain", grams: 15, karat: 14 },
  { name: "18K bangle", grams: 20, karat: 18 },
  { name: "22K bangle", grams: 25, karat: 22 },
];

const FAQS: Faq[] = [
  {
    question: "Is broken gold jewelry worth less?",
    answer:
      "Not as gold. The metal in a snapped chain is worth the same per gram as the metal in a new one. Broken only matters for a piece someone would have bought to wear.",
  },
  {
    question: "Will I get back what I paid for my jewelry?",
    answer:
      "Usually not. The store price covered design, labor and the shop's profit as well as the metal. The exception is gold bought long ago at a much lower gold price, where the metal alone can be worth more than you paid.",
  },
  {
    question: "Can I sell an engagement ring as gold?",
    answer:
      "You can, but the setting is only a few grams. The stone may matter more, and many gold buyers pay little or nothing for it. See a jeweler first.",
  },
  {
    question: "Is white gold or rose gold worth less than yellow gold?",
    answer:
      "No. The color comes from the metals mixed with the gold. 14K white, rose and yellow gold are all 14 parts gold in 24.",
  },
];

export default async function Page() {
  const price = await getPriceBasis();
  return (
    <PageFrame
      path={PATH}
      crumb="Sell gold jewelry"
      parent={{ name: "Sell", path: "/sell" }}
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Sell it as gold when nobody would buy it to wear: broken chains, single earrings, bent or worn-out rings, and plain
          pieces you don&apos;t want. Don&apos;t sell signed, antique or well-made pieces by weight until a jeweler has seen
          them. They can be worth more whole.
        </>
      }
      faqs={FAQS}
      sources={[SOURCES.bbb, SOURCES.ftcGold]}
      related={[
        { href: "/guide/how-to-sell-gold-jewelry", label: "How to sell gold jewelry, step by step" },
        { href: "/worth/14k-gold-chain", label: "What a 14K chain is worth" },
        { href: "/worth/18k-bracelet-or-watch", label: "What an 18K bracelet is worth" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
      ]}
    >
      <BuyingStatus />

      {price && (
        <Section title="What the gold in common pieces is worth">
          <P>The weights are examples. Weigh yours, because the same style can be twice as heavy or half as heavy.</P>
          <Table
            head={["Piece", "Example weight", "Gold content"]}
            rows={PIECES.map((p) => [p.name, `${p.grams} g`, usd(price.melt(p.grams, p.karat))])}
            caption={`${price.line} Before fees, not an offer.`}
          />
          <P>
            Put your own weight in the <A href="/gold-calculator">gold calculator</A>.
          </P>
        </Section>
      )}

      <Section title="Sell as gold">
        <Bullets
          items={[
            <>Chains with broken links or clasps, and tangled lots.</>,
            <>Single earrings and backs, if they&apos;re stamped gold.</>,
            <>Bent, cut or worn-thin rings.</>,
            <>Class rings nobody in the family wants. <A href="/worth/class-ring">Take the stone off the weight</A>.</>,
            <>Plain pieces in styles you&apos;ll never wear.</>,
          ]}
        />
      </Section>

      <Section title="Have looked at first">
        <Bullets
          items={[
            <>
              <B>A name or logo.</B> A signed piece can sell for several times its gold.
            </>,
            <>
              <B>Real stones.</B> Diamonds, sapphires, emeralds and natural pearls need a jeweler, not a scale.
            </>,
            <>
              <B>Age.</B> Hand engraving, odd stamps and old clasps can be a sign that collectors care.
            </>,
            <>
              <B>Watches.</B> Look up the maker and reference. <A href="/worth/18k-bracelet-or-watch">More on gold watches</A>.
            </>,
          ]}
        />
      </Section>

      <Section title="Leave out of the pile">
        <P>
          Anything marked GP, GF, GEP, HGE or RGP is a layer of gold over another metal. 925 is silver. Mixed in with karat
          gold, they give a buyer a reason to price the whole bag low.
        </P>
      </Section>
    </PageFrame>
  );
}
