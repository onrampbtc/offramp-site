import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/worth/gold-coins";
const TITLE = "How much are gold coins worth?";
const DESCRIPTION =
  "The gold in American Eagles, Buffalos and pre-1933 US gold coins, worked out from the weights set in federal law, with today's value of the metal and when a coin is worth more.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

// Modern coins: 31 U.S.C. 5112 sets the total weight and the fine gold content.
const MODERN = [
  { name: "American Eagle, $50", grams: 33.931, oz: 1 },
  { name: "American Eagle, $25", grams: 16.966, oz: 1 / 2 },
  { name: "American Eagle, $10", grams: 8.483, oz: 1 / 4 },
  { name: "American Eagle, $5", grams: 3.393, oz: 1 / 10 },
  { name: "American Buffalo, $50", grams: GRAMS_PER_TROY_OZ, oz: 1 },
];
// Old coins: the 1837 act sets the weight in grains, 480 to a troy ounce, at 900 parts gold per 1,000.
const GRAINS_PER_OZ = 480;
const OLD = [
  { name: "Double eagle, $20", grains: 516 },
  { name: "Eagle, $10", grains: 258 },
  { name: "Half eagle, $5", grains: 129 },
  { name: "Quarter eagle, $2.50", grains: 64.5 },
].map((c) => ({
  name: c.name,
  grams: (c.grains / GRAINS_PER_OZ) * GRAMS_PER_TROY_OZ,
  oz: (c.grains / GRAINS_PER_OZ) * 0.9,
}));

export default async function Page() {
  const price = await getPriceBasis();
  const val = (oz: number) => (price ? usd(oz * price.spot) : "");
  const rows = (list: { name: string; grams: number; oz: number }[]) =>
    list.map((c) => [c.name, `${c.grams.toFixed(2)} g`, `${c.oz.toFixed(4)} oz`, ...(price ? [val(c.oz)] : [])]);
  const head = ["Coin", "Total weight", "Gold in it (troy)", ...(price ? ["Value of the gold"] : [])];

  const faqs: Faq[] = [
    {
      question: "Is an American Gold Eagle pure gold?",
      answer:
        "No, but it holds a full ounce. The $50 coin weighs 33.931 grams because copper and silver are added to make it harder. The gold inside is one troy ounce, 31.1035 grams, so the coin is about 91.7% gold, or 22K.",
    },
    {
      question: "How much gold is in a $20 gold coin?",
      answer: `A US double eagle at the standard weight holds ${OLD[0].oz.toFixed(4)} troy ounces of gold.${
        price ? ` At ${usd(price.spot)} an ounce on ${price.date}, that's ${val(OLD[0].oz)} of metal.` : ""
      } The date, mint mark and condition can make the coin worth more than that.`,
    },
    {
      question: "Should I clean gold coins before I sell them?",
      answer:
        "No. Cleaning leaves marks that collectors and dealers can see, and it can take away any value above the gold. Leave coins as you found them, in their holders if they have them.",
    },
    {
      question: "Are commemorative and foreign gold coins worth their gold too?",
      answer:
        "Yes, but you need the exact weight and purity of that coin. Look both up from the mint that made it, then multiply the pure gold in troy ounces by the price. Some medals and tokens sold as gold are only plated.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Gold coins"
      parent={{ name: "Calculators", path: "/calculators" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        price ? (
          <>
            A one-ounce American Eagle or Buffalo holds {usd(price.spot)} of gold, and an old US $20 gold piece holds{" "}
            {val(OLD[0].oz)}, with gold at {usd(price.spot)} a troy ounce on {price.date}. Coins can sell for more or less
            than that. Rare dates and fine condition add value; a dealer&apos;s margin takes some away.
          </>
        ) : (
          <>
            A gold coin is worth at least the gold in it, which the law sets for US coins. Rare dates and fine condition add
            value; a dealer&apos;s margin takes some away.
          </>
        )
      }
      faqs={faqs}
      sources={[SOURCES.coinLaw, SOURCES.coinage1837, SOURCES.nist]}
      related={[
        { href: "/sell-coins", label: "How to sell gold coins" },
        { href: "/blog/how-to-sell-gold-coins-online", label: "Selling coins online" },
        { href: "/calculators/junk-silver", label: "Old US silver coins" },
        { href: "/gold-price", label: "Gold price today" },
      ]}
    >
      <Section title="Modern US gold coins">
        <P>
          Congress wrote the weights into law, so there&apos;s no guessing. These are the American Eagle and the American
          Buffalo.
        </P>
        <Table head={head} rows={rows(MODERN)} caption={price ? price.line : undefined} />
      </Section>

      <Section title="US gold coins from 1837 to 1933">
        <P>
          The Coinage Act of 1837 set these at 900 parts gold in 1,000. We worked out the gold from the weight in the act. The
          $20 coin came later, at twice the weight of the $10.
        </P>
        <Table head={head} rows={rows(OLD)} caption={price ? `${price.line} At full weight. A worn coin holds slightly less.` : undefined} />
        {price && (
          <Worked
            title="The math for a $10 eagle"
            lines={[
              ["258 grains ÷ 480", `${(258 / 480).toFixed(4)} troy ounces in total`],
              ["× 0.900 gold", `${OLD[1].oz.toFixed(5)} troy ounces of gold`],
              [`× ${usd(price.spot)} an ounce`, `${val(OLD[1].oz)} of gold`],
            ]}
          />
        )}
      </Section>

      <Section title="Gold value or collector value?">
        <P>Every gold coin has a floor, the metal. Some have a second, higher price that comes from collectors.</P>
        <Bullets
          items={[
            <>
              <B>Modern Eagles and Buffalos</B> usually trade close to their gold, because so many were made. Proof coins in
              original boxes can be different.
            </>,
            <>
              <B>Pre-1933 coins</B> are where people lose money. A common date may be worth a little over its gold. A scarce
              one with a small mint mark can be worth many times as much.
            </>,
            <>
              <B>Coins in sealed plastic holders</B> have been graded. Keep them sealed and search for the number on the
              label.
            </>,
          ]}
        />
        <P>
          A gold buyer who prices only by weight isn&apos;t the right first stop for an old coin. Show it to a coin dealer,
          and get two opinions, before you sell it as metal.
        </P>
      </Section>

      <Section title="What to write down before you call anyone">
        <Bullets
          items={[
            <>The face value, the date and any small letter near the date or eagle. That letter is the mint mark.</>,
            <>The weight in grams, to a tenth if your scale allows it.</>,
            <>Whether it has been in a ring or pendant mount. A soldered or drilled coin is usually priced as gold only.</>,
            <>A photo of both sides.</>,
          ]}
        />
        <P>
          Then read <A href="/sell-coins">how to sell gold coins</A> for the order to do things in.
        </P>
      </Section>
    </PageFrame>
  );
}
