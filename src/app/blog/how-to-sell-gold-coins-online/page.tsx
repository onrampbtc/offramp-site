import { A, B, Bullets, P, PageFrame, Section, type Faq } from "@/components/Article";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/blog/how-to-sell-gold-coins-online";
const TITLE = "How to sell gold coins online";
const DESCRIPTION =
  "Identify the coin, get a local offer to compare, choose a dealer, auction or marketplace, and ship it so you're covered. Steps for selling gold coins online without losing the collector value.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "How much is a one-ounce gold coin worth online?",
      answer: price
        ? `A coin with one troy ounce of fine gold held ${usd(price.spot)} of gold on ${price.date}. Dealers' buying prices sit near that for common coins, and differ from dealer to dealer. Check several on the same day.`
        : "Start with the price of a troy ounce of gold that day. Dealers' buying prices sit near it for common coins, and differ from dealer to dealer.",
    },
    {
      question: "Should I have my coins graded before I sell?",
      answer:
        "Only if a dealer tells you the grade could change the price by more than grading costs. For a common bullion coin it usually won't. For a scarce old coin in fine condition it can.",
    },
    {
      question: "Can I sell inherited gold coins online?",
      answer:
        "Yes, once the estate allows it. Keep the appraisal or the gold price from the date of death, because that value is usually your starting point for tax.",
    },
    {
      question: "What's the biggest mistake people make?",
      answer:
        "Selling an old coin at its gold weight. Cleaning it first is the second. Both throw away the part of the value that collectors pay for.",
    },
  ];
  return (
    <PageFrame
      path={PATH}
      crumb="Selling gold coins online"
      parent={{ name: "Blog", path: "/blog" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          Work out exactly which coins you have, then get one local offer so you have a number to beat. Sell common bullion
          coins to a dealer who posts buying prices, and scarce coins through a specialist or an auction. Before you ship,
          settle the price, the return terms and who insures the package.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.coinLaw, SOURCES.bbb, SOURCES.irsBasis]}
      related={[
        { href: "/worth/gold-coins", label: "What gold coins are worth" },
        { href: "/sell-coins", label: "How to sell gold coins and bars" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/calculators/junk-silver", label: "Old US silver coins" },
      ]}
    >
      <Section title="1. Name the coin">
        <P>
          Write down the country, the face value, the date and the mint mark, and weigh it in grams. Modern coins usually state
          their gold on the coin. For US coins, <A href="/worth/gold-coins">our gold coin page</A> lists the weights set by law.
        </P>
        <P>
          If the date is 1933 or earlier, or the coin is in a sealed holder, stop and look up what that date and grade has sold
          for. That one check is worth more than all the others.
        </P>
      </Section>

      <Section title="2. Get a local number first">
        <P>
          Take the coins to a nearby coin dealer and ask for a price per coin in writing. You don&apos;t have to sell. The
          Better Business Bureau suggests local quotes even for people who plan to sell online, and now you know what the online
          price has to beat after shipping.
        </P>
      </Section>

      <Section title="3. Choose where to sell">
        <Bullets
          items={[
            <>
              <B>Online bullion dealers</B> suit modern coins. Many post buying prices and lock one by phone or on the site. Ask
              how long the price holds and what happens if the coins arrive late.
            </>,
            <>
              <B>Coin specialists and auctions</B> suit scarce coins. Expect a seller&apos;s fee and a wait. Ask for recent
              results for the same coin.
            </>,
            <>
              <B>Marketplaces</B> can reach collectors directly. You pay fees, handle returns and carry the risk of a buyer who
              says the coin wasn&apos;t real.
            </>,
          ]}
        />
      </Section>

      <Section title="4. Ship it like it matters">
        <Bullets
          ordered
          items={[
            <>Photograph both sides of each coin, the list and the packed box.</>,
            <>Keep coins in their holders or in separate soft flips so they can&apos;t rub.</>,
            <>Ask the insurer in writing if gold coins are covered, up to what value. Many ordinary policies leave them out.</>,
            <>Use tracking and a signature. Don&apos;t write anything about gold or coins on the outside.</>,
            <>Follow the buyer&apos;s packing steps exactly, so a claim can&apos;t be refused over a detail.</>,
          ]}
        />
      </Section>

      <Section title="5. Keep the paper">
        <P>
          Save the offer, the tracking, the final statement and the proof of payment with what you paid for the coins. You may
          owe tax on a gain, and coins are treated as collectibles. A tax professional can tell you what applies to you.
        </P>
      </Section>
    </PageFrame>
  );
}
