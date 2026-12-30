import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/blog/best-place-to-sell-gold";
const TITLE = "Where is the best place to sell gold?";
const DESCRIPTION =
  "The best place depends on the piece. Jewelers, coin dealers, pawn shops, mail-in buyers, refiners and auctions compared by what they suit, what to watch for and how to check the price.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const PLACES = [
  ["Local jeweler", "Signed or stone-set jewelry, plain gold", "Ask if they buy for resale or for scrap. The price can differ."],
  ["Coin or bullion dealer", "Coins, bars, heavy gold", "Ask for a price per coin, and whether they've checked the date."],
  ["Pawn shop", "Speed, small lots, or a loan", "Say you're selling. Ask for the price per gram by karat."],
  ["Mail-in gold buyer", "Plain gold when local offers are weak", "Settle insurance, return terms and fees before you ship."],
  ["Refiner", "Large lots, dental gold", "Ask about minimums, fees and how long payment takes."],
  ["Auction or consignment", "Designer, antique, rare coins, watches", "Fees come out of the sale price, and it takes weeks or months."],
  ["Online marketplace", "Pieces a person will want to wear or collect", "You carry the risk of fees, returns and fraud."],
];

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "Who pays the most for gold?",
      answer:
        "No single kind of buyer always does. Shops set their own shares, and those change with the size of the lot and how busy they are. Two or three written offers on the same day will tell you more than any ranking.",
    },
    {
      question: "Is it safe to sell gold online?",
      answer:
        "It can be, if you do the checking first. Look up complaints, get the return terms in writing, photograph and weigh each piece, and use insured shipping that covers the full value of the gold. Don't send anything you couldn't bear to lose.",
    },
    {
      question: "Are gold parties and hotel buyers a good idea?",
      answer:
        "Usually not. The Better Business Bureau warns that pop-up buyers often pay much less, and you may not be able to find them afterward. If you go, know your gold content first and be ready to leave.",
    },
    {
      question: "When is the best time to sell?",
      answer:
        "When you know what you have, you've had time to think, and you have more than one offer. Nobody can tell you what gold will do next month, us included.",
    },
  ];
  return (
    <PageFrame
      path={PATH}
      crumb="Best place to sell gold"
      parent={{ name: "Blog", path: "/blog" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          It depends on the piece. Plain or broken gold goes to whoever pays the largest share of its gold content after fees,
          so ask a jeweler, a coin dealer and one other buyer on the same day. Coins, signed jewelry and watches should go to
          someone who sells them whole, because metal may be the smaller part of their value.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.bbb]}
      related={[
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/guide/pawn-shop-gold-prices", label: "How pawn shops price gold" },
        { href: "/sell-coins", label: "Selling gold coins" },
        { href: "/austin", label: "Our Austin office" },
      ]}
    >
      <Section title="Seven places, and what each is good for">
        <Table text head={["Where", "Suits", "Watch for"]} rows={PLACES} />
        <P>
          We&apos;ve left out payout percentages on purpose. You&apos;ll find plenty online, including on older versions of
          this page. We couldn&apos;t trace them to a current, independent survey, so we took ours down.
        </P>
      </Section>

      <Section title="How to pick for your piece">
        <Bullets
          items={[
            <>
              <B>Broken chain, single earring, plain band:</B> a jeweler and a coin dealer, then a pawn shop or a mail-in buyer
              if you want a third.
            </>,
            <>
              <B>Anything signed:</B> a jeweler who sells pre-owned pieces, or an auction house.
            </>,
            <>
              <B>A coin you can&apos;t identify:</B> a coin dealer first. <A href="/worth/gold-coins">Look up its gold</A> before
              you go.
            </>,
            <>
              <B>Dental gold:</B> a refiner or a buyer who pays for platinum and palladium too.
            </>,
            <>
              <B>A box from an estate:</B> don&apos;t sell it as a box.{" "}
              <A href="/guide/sell-inherited-gold">Sort it first</A>.
            </>,
          ]}
        />
      </Section>

      <Section title="What makes one offer better than another">
        <P>
          One thing: the share of the gold content you keep after fees.
          {price &&
            ` A 10 gram 14K bracelet holds ${usd(price.melt(10, 14))} of gold at ${usd(price.spot)} an ounce (${price.date}). An offer of ${usd(price.melt(10, 14) * 0.6)} is 60% of it, and one of ${usd(price.melt(10, 14) * 0.8)} is 80%. Those are examples, not quotes.`}{" "}
          Convenience counts too, but you should know what it&apos;s costing you.
        </P>
        <P>
          The <A href="/calculators/pawn-comparison">offer calculator</A> works out the share for you.
        </P>
      </Section>

      <Section title="Check the buyer before the price">
        <Bullets
          items={[
            <>Is there an address you can visit and a phone a person answers?</>,
            <>What do complaints say, and did the business answer them?</>,
            <>Does your state or city license gold buyers? If it does, look this one up.</>,
            <>Will they weigh and test in front of you, or show you how it was done?</>,
            <>Will they put the offer in writing and let you leave with it?</>,
          ]}
        />
        <P>
          Offramp is a gold company too, so treat us the same way. We&apos;re new, we have{" "}
          <A href="/reviews">no reviews yet</A>, and you should ask us everything on that list.
        </P>
      </Section>
    </PageFrame>
  );
}
