import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GoldCalc } from "@/components/GoldCalc";
import { WebApplicationJsonLd } from "@/components/JsonLd";
import { SellNext } from "@/components/SellNext";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { SITE, pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/gold-calculator";
const DESCRIPTION =
  "Free gold calculator. Pick the karat, enter grams, pennyweight or troy ounces, and see what the gold is worth, with the price and date used.";
export const metadata = pageMeta(PATH, "Gold Calculator: What Is My Gold Worth Today?", DESCRIPTION);

const KARATS = [10, 14, 18, 22, 24];
const STAMPS: Record<number, string> = {
  10: "10K, 417, 416",
  14: "14K, 585, 583",
  18: "18K, 750",
  22: "22K, 916",
  24: "24K, 999",
};

export default async function GoldCalculatorPage() {
  const price = await getPriceBasis();

  const faqs: Faq[] = [
    {
      question: "How do I calculate what my gold is worth?",
      answer: `Multiply the weight in grams by the karat over 24, divide by 31.1035, then multiply by the gold price per troy ounce.${
        price
          ? ` For 10 grams of 14K at ${usd(price.spot)} an ounce on ${price.date}, that's ${usd(price.melt(10, 14))}.`
          : ""
      }`,
    },
    {
      question: "Is this what a buyer will pay me?",
      answer:
        "No. It's the value of all the gold in the piece. A buyer takes out testing, refining and their margin, so an offer will be lower. How much lower varies a lot, which is why it's worth getting more than one.",
    },
    {
      question: "What's the difference between a troy ounce and a regular ounce?",
      answer:
        "Gold is priced by the troy ounce, which is 31.1035 grams. A kitchen or postal ounce is about 28.35 grams. If you weigh in regular ounces and use the troy price, you'll overstate your gold by nearly 10%. Weighing in grams avoids the problem.",
    },
    {
      question: "How do I find the karat?",
      answer:
        "Look inside a ring band, on a chain's clasp, or on an earring post. A magnifying glass or a phone camera helps. Numbers like 585 and 750 are parts per thousand: 585 is 14K and 750 is 18K. Letters such as GP, GF or HGE mean a gold layer over another metal.",
    },
    {
      question: "Do stones count?",
      answer:
        "Not in this number. A stone adds weight that isn't gold, so take it off before you trust the result. A good stone can have value of its own. Ask a jeweler about it separately.",
    },
  ];

  return (
    <>
      <PageFrame
        path={PATH}
        crumb="Gold calculator"
        parent={{ name: "Calculators", path: "/calculators" }}
        title="Gold calculator"
        description={DESCRIPTION}
        article={false}
        next={false}
        answer={
          price ? (
            <>
              Pick the karat and enter the weight to see what the gold in your piece is worth. On {price.date}, at{" "}
              {usd(price.spot)} a troy ounce, a gram held {usd(price.melt(1, 14))} of gold at 14K and{" "}
              {usd(price.melt(1, 18))} at 18K. That&apos;s before fees and isn&apos;t an offer.
            </>
          ) : (
            <>
              Pick the karat and enter the weight to see what the gold in your piece is worth, before fees. It isn&apos;t an
              offer, and a buyer will pay less.
            </>
          )
        }
        faqs={faqs}
        faqTitle="Gold calculator questions"
        sources={[SOURCES.nist, SOURCES.ftcGold, SOURCES.lbma]}
        related={[
          { href: "/gold-price", label: "Gold price today" },
          { href: "/calculators/14k", label: "14K calculator" },
          { href: "/calculators/scrap", label: "Scrap gold calculator" },
          { href: "/calculators/dental", label: "Dental gold calculator" },
          { href: "/widget", label: "Put this calculator on your site" },
        ]}
      >
        <WebApplicationJsonLd name="Gold calculator" description={DESCRIPTION} url={`${SITE}${PATH}`} />
        <GoldCalc share />

        {price && (
          <Section title="Gold content by karat">
            <Table
              head={["Karat", "Common stamps", "Gold in it", "Per gram", "Per pennyweight"]}
              rows={KARATS.map((k) => [
                `${k}K`,
                STAMPS[k],
                k === 24 ? "99.9%" : `${((k / 24) * 100).toFixed(1)}%`,
                usd(price.melt(1, k)),
                usd(price.melt(GRAMS_PER_TROY_OZ / 20, k)),
              ])}
              caption={price.line}
            />
          </Section>
        )}

        <Section title="How the math works">
          <P>
            Gold is quoted by the troy ounce of pure metal. Your piece is weighed in grams and is only partly gold. So
            there are three steps: find the pure gold, turn grams into troy ounces, and multiply by the price.
          </P>
          {price && (
            <Worked
              title="A 22 gram chain stamped 14K"
              lines={[
                ["22 g × 14/24", `${((22 * 14) / 24).toFixed(2)} g of pure gold`],
                [`÷ ${GRAMS_PER_TROY_OZ}`, `${((22 * 14) / 24 / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
                [`× ${usd(price.spot)} an ounce`, `${usd(price.melt(22, 14))} of gold`],
              ]}
              note={`${price.line} Gold content before fees, not an offer.`}
            />
          )}
        </Section>

        <Section title="Get a better number">
          <Bullets
            items={[
              <>
                <B>Weigh in grams.</B> A small digital scale that reads to 0.1 gram is plenty.
              </>,
              <>
                <B>Weigh each karat separately.</B> One 10K ring in a 14K pile throws off both.
              </>,
              <>
                <B>Take off what isn&apos;t gold.</B> Stones, steel springs, watch parts and thread.
              </>,
              <>
                <B>Doubt the stamp a little.</B> It&apos;s the maker&apos;s claim. A buyer will test the metal and pay on
                the test. <A href="/learn/gold-stamps">What the stamps mean</A>.
              </>,
            ]}
          />
          <P>
            When you have an offer in hand, <A href="/calculators/pawn-comparison">check it against the gold</A>.
          </P>
        </Section>
      </PageFrame>
      <SellNext source="gold-calculator" />
      <div className="h-16" />
    </>
  );
}
