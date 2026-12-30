import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { GoldCalc } from "@/components/GoldCalc";
import { WebApplicationJsonLd } from "@/components/JsonLd";
import { getPriceBasis, usd } from "@/lib/melt";
import { SITE, pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/calculators/scrap";
const DESCRIPTION =
  "Free scrap gold calculator. Enter the karat and weight in grams, pennyweight or troy ounces to see the value of the gold, with the price and date used.";
export const metadata = pageMeta(PATH, "Scrap Gold Calculator: What Is My Scrap Gold Worth?", DESCRIPTION);

// A pile a person might really have. The maths below comes from these rows.
const PILE = [
  { item: "Broken 14K chain", grams: 12, karat: 14 },
  { item: "Two single 14K earrings", grams: 3, karat: 14 },
  { item: "10K ring, stone out", grams: 6, karat: 10 },
  { item: "Bent 18K band", grams: 5, karat: 18 },
];

export default async function ScrapPage() {
  const price = await getPriceBasis();
  const total = price ? PILE.reduce((s, p) => s + price.melt(p.grams, p.karat), 0) : 0;
  const grams = PILE.reduce((s, p) => s + p.grams, 0);
  const allTen = price ? price.melt(grams, 10) : 0;

  const faqs: Faq[] = [
    {
      question: "What counts as scrap gold?",
      answer:
        "Any gold that's worth its metal and nothing more: broken chains, single earrings, bent rings, dental gold and pieces nobody wants to wear. It doesn't have to be broken, and broken gold has the same gold in it as gold that isn't.",
    },
    {
      question: "How much is a gram of scrap gold worth?",
      answer: price
        ? `It depends on the karat. At ${usd(price.spot)} a troy ounce on ${price.date}, a gram holds ${usd(price.melt(1, 10))} of gold at 10K, ${usd(price.melt(1, 14))} at 14K and ${usd(price.melt(1, 18))} at 18K. A buyer pays less than that.`
        : "It depends on the karat and the day's gold price. Multiply the grams by the karat over 24, divide by 31.1035 and multiply by the price of a troy ounce. A buyer pays less than that.",
    },
    {
      question: "Should I melt or clean my gold before I sell it?",
      answer:
        "No. Melting destroys the stamps that show what each piece is, and a buyer then has to test an unmarked lump. Cleaning doesn't add gold. Leave the pieces as they are and sort them by karat.",
    },
    {
      question: "What does dwt mean on a scrap offer?",
      answer:
        "Pennyweight. There are 20 in a troy ounce, so one is about 1.555 grams. If one buyer quotes by the gram and another by the pennyweight, convert before you compare.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Scrap gold calculator"
      parent={{ name: "Calculators", path: "/calculators" }}
      title="Scrap gold calculator"
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        price ? (
          <>
            Pick the karat, enter the weight, and you&apos;ll see the value of the gold in it. On {price.date}, scrap gold
            held {usd(price.melt(1, 10))} of gold a gram at 10K, {usd(price.melt(1, 14))} at 14K and{" "}
            {usd(price.melt(1, 18))} at 18K. That&apos;s before fees and isn&apos;t an offer. Buyers pay less.
          </>
        ) : (
          <>
            Pick the karat, enter the weight, and you&apos;ll see the value of the gold in it. That&apos;s before fees and
            isn&apos;t an offer. Buyers pay less.
          </>
        )
      }
      faqs={faqs}
      faqTitle="Scrap gold questions"
      sources={[SOURCES.bbb, SOURCES.nist, SOURCES.ftcGold]}
      related={[
        { href: "/guide/how-to-sell-scrap-gold", label: "How to sell scrap gold" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/calculators/dental", label: "Dental gold calculator" },
        { href: "/calculators/pawn-comparison", label: "Check an offer" },
      ]}
    >
      <WebApplicationJsonLd name="Scrap gold calculator" description={DESCRIPTION} url={`${SITE}${PATH}`} />
      <GoldCalc />

      <Section title="Sort by karat first">
        <P>
          This is the step that costs people money. If a mixed pile goes on the scale together, the buyer can only price it
          at the lowest karat in it. The Better Business Bureau gives the same advice: don&apos;t let pieces of different
          karats be weighed together.
        </P>
        {price && (
          <>
            <Table
              head={["In the drawer", "Weight", "Karat", "Gold content"]}
              rows={[
                ...PILE.map((p) => [p.item, `${p.grams} g`, `${p.karat}K`, usd(price.melt(p.grams, p.karat))]),
                [<B key="t">Sorted total</B>, `${grams} g`, "", <B key="v">{usd(total)}</B>],
              ]}
              caption={price.line}
            />
            <P>
              Weighed as one {grams} gram pile and priced as 10K, the same gold comes to {usd(allTen)}. Sorting it is worth{" "}
              {usd(total - allTen)} in this example, before any buyer&apos;s cut.
            </P>
          </>
        )}
      </Section>

      <Section title="What to pull out of the pile">
        <Bullets
          items={[
            <>
              <B>Plated and filled pieces.</B> GP, GEP, HGE, RGP, GF and 1/20 all mean a layer of gold over another metal.
              They don&apos;t belong in this calculator. <A href="/learn/gold-stamps">The stamp guide</A> lists the marks.
            </>,
            <>
              <B>Stones and non-gold parts.</B> Steel springs in clasps, watch movements and gems all add weight that
              isn&apos;t gold.
            </>,
            <>
              <B>Pieces worth more whole.</B> Signed jewelry, old coins and antiques can sell for more than their metal.
              Ask a jeweler or coin dealer before you treat them as scrap.
            </>,
            <>
              <B>Anything with no stamp.</B> It may still be gold. Keep it in its own bag and have it tested.
            </>,
          ]}
        />
      </Section>

      <Section title="How the calculator works">
        <P>
          Weight in grams, times the karat over 24, divided by 31.1035, times the gold price per troy ounce. So 14K is
          14/24, or 58.3% gold. Marks in thousandths say the same thing: 417 is 10K, 585 is 14K and 750 is 18K. We price
          24K at 99.9%, the usual stamp on it.
        </P>
        <P>
          The gold price is a market price for pure gold in large bars, and nobody pays that for a bag of broken chains.
          What comes off is testing, refining and the buyer&apos;s margin.{" "}
          <A href="/learn/how-gold-is-priced">How gold is priced</A> goes through each one.
        </P>
      </Section>
    </PageFrame>
  );
}
