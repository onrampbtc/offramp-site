import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { DatasetJsonLd } from "@/components/JsonLd";
import { DrawdownChart, RECORD } from "@/components/DrawdownChart";
import { SellNext } from "@/components/SellNext";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { SITE, pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/gold-price";
const DESCRIPTION =
  "Today's gold price in dollars per troy ounce, gram and pennyweight, and what that makes 10K, 14K, 18K, 22K and 24K gold worth, with the date of the price.";
export const metadata = pageMeta(PATH, "Gold Price Today Per Gram, Ounce and Karat", DESCRIPTION);

const KARATS = [24, 22, 18, 14, 10];

export default async function GoldPricePage() {
  const price = await getPriceBasis();
  const off = price ? Math.round((1 - price.spot / RECORD.price) * 1000) / 10 : 0;

  const faqs: Faq[] = [
    {
      question: "What is the price of gold today?",
      answer: price
        ? `The price on this page is ${usd(price.spot)} per troy ounce, dated ${price.date}. That's ${usd(price.perGram)} per gram of pure gold.`
        : "The price isn't loading right now. Try again in a few minutes.",
    },
    {
      question: "How much is a gram of 14K gold worth today?",
      answer: price
        ? `${usd(price.melt(1, 14))} on ${price.date}. 14K is 14/24 gold, so take the price per troy ounce, divide by 31.1035, and multiply by 14/24. That's the gold in it, and a buyer pays less.`
        : "Take the price per troy ounce, divide by 31.1035, and multiply by 14/24. That's the gold in it, and a buyer pays less.",
    },
    {
      question: "What was the highest gold price ever?",
      answer: `The highest price in the series we use, the Royal Canadian Mint's, was ${usd(RECORD.price, 0)} per troy ounce on January 28, 2026. Other sources record slightly different highs because they measure at different times of day.`,
    },
    {
      question: "Why is the price here different from another site?",
      answer:
        "Gold trades nearly around the clock, and every site takes its reading at a different moment and from a different source. Small differences are normal. What matters when you sell is which price the buyer used and at what time, so ask.",
    },
    {
      question: "Does Offramp set or predict the gold price?",
      answer:
        "No. The price comes from the market, and we don't forecast it. We show the price we used and its date so you can check our math.",
    },
  ];

  return (
    <>
      <PageFrame
        path={PATH}
        crumb="Gold price"
        eyebrow="Gold price"
        title="Gold price today"
        description={DESCRIPTION}
        article={false}
        next={false}
        answer={
          price ? (
            <>
              Gold is {usd(price.spot)} per troy ounce, dated {price.date}. That&apos;s {usd(price.perGram)} per gram of pure
              gold and {usd(price.melt(1, 14))} per gram of 14K. These are market prices for the metal. A buyer pays less for
              jewelry, coins and scrap.
            </>
          ) : (
            <>
              The gold price isn&apos;t loading right now, so we won&apos;t show a number. Try again in a few minutes.
            </>
          )
        }
        faqs={faqs}
        faqTitle="Gold price questions"
        sources={[SOURCES.lbma, SOURCES.nist]}
        related={[
          { href: "/prices/14k-gold-price-per-gram", label: "14K price per gram" },
          { href: "/prices/10k-gold-price-per-gram", label: "10K price per gram" },
          { href: "/prices/18k-gold-price-per-gram", label: "18K price per gram" },
          { href: "/gold-calculator", label: "Gold calculator" },
          { href: "/learn/how-gold-is-priced", label: "How gold is priced" },
        ]}
      >
        <DatasetJsonLd name="Gold price by weight and karat" description={DESCRIPTION} url={`${SITE}${PATH}`} />

        {price && (
          <>
            <Section title="Price by weight">
              <Table
                head={["Unit of pure gold", "Price"]}
                rows={[
                  ["Troy ounce (31.1035 g)", usd(price.spot)],
                  ["Pennyweight (1/20 troy ounce)", usd(price.spot / 20)],
                  ["Gram", usd(price.perGram)],
                  ["Kilogram", usd(price.perGram * 1000)],
                ]}
                caption={price.line}
              />
            </Section>

            <Section title="Price by karat">
              <P>Jewelry isn&apos;t pure gold. These are the values of the gold inside one gram, by stamp.</P>
              <Table
                head={["Karat", "Gold in it", "Per gram", "Per 10 grams", "Per pennyweight"]}
                rows={KARATS.map((k) => [
                  `${k}K`,
                  k === 24 ? "99.9%" : `${((k / 24) * 100).toFixed(1)}%`,
                  usd(price.melt(1, k)),
                  usd(price.melt(10, k)),
                  usd(price.melt(GRAMS_PER_TROY_OZ / 20, k)),
                ])}
                caption={`${price.line} Gold content before fees, not an offer.`}
              />
            </Section>
          </>
        )}

        <Section title="Where gold stands against its record">
          {price ? (
            <P>
              Gold reached {usd(RECORD.price, 0)} on January 28, 2026. The price above is {Math.abs(off)}%{" "}
              {off >= 0 ? "below" : "above"} that. It tells you where the price has been. It doesn&apos;t tell you where
              it&apos;s going.
            </P>
          ) : (
            <P>Gold reached {usd(RECORD.price, 0)} on January 28, 2026.</P>
          )}
          <DrawdownChart spot={price?.spot ?? 0} asOf={new Date().toISOString()} />
        </Section>

        <Section title="What this price is, and isn't">
          <Bullets
            items={[
              <>
                <B>It&apos;s for pure gold in large amounts.</B> Big bars trade near it. A ring doesn&apos;t.
              </>,
              <>
                <B>It moves all day.</B> This page refreshes about once an hour and shows the date. For a benchmark that
                contracts can point to, the industry uses the <A href={SOURCES.lbma.href}>LBMA Gold Price</A>, which is set
                by an electronic auction.
              </>,
              <>
                <B>It isn&apos;t an offer.</B> Testing, refining and a buyer&apos;s margin come out before you&apos;re paid.{" "}
                <A href="/learn/how-gold-is-priced">See how that works</A>.
              </>,
            ]}
          />
        </Section>
      </PageFrame>
      <SellNext source="gold-price" />
      <div className="h-16" />
    </>
  );
}
