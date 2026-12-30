import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/sell-coins";
const TITLE = "How to sell gold coins and bars";
const DESCRIPTION =
  "Find out if a coin is worth more than its gold before you sell it. Which coins trade near the metal, which need a coin dealer, and how to compare offers on coins and bars.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "Should I sell gold coins to a gold buyer or a coin dealer?",
    answer:
      "Start with a coin dealer for anything old, graded or unusual, because a gold buyer may price only the metal. For modern bullion coins, ask both. The gold content is the same, so the larger share wins.",
  },
  {
    question: "Should I take coins out of their holders?",
    answer:
      "No. A sealed holder from a grading company is part of the coin's value. Mint packaging and certificates can help too, so keep them together.",
  },
  {
    question: "Do gold bars need to be tested?",
    answer:
      "Expect it. A stamp and serial number help, but bars have been faked, and a buyer will check. Keep the sealed card and receipt if you have them.",
  },
  {
    question: "Do I owe tax when I sell gold coins?",
    answer:
      "You may, on a gain. The IRS treats coins and bullion as collectibles, with a top long-term rate of 28%. Your gain depends on what you paid or, if you inherited them, usually the value on the date of death. Ask a tax professional.",
  },
];

export default async function Page() {
  const price = await getPriceBasis();
  return (
    <PageFrame
      path={PATH}
      crumb="Sell gold coins"
      parent={{ name: "Sell", path: "/sell" }}
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Work out the gold in each coin first, then check whether collectors would pay more. Modern bullion coins usually trade
          near their gold. Old, scarce or graded coins can be worth far more, so show those to a coin dealer before anyone buys
          them by weight. Never clean them.
        </>
      }
      faqs={FAQS}
      sources={[SOURCES.coinLaw, SOURCES.irsCollectibles, SOURCES.irsBasis]}
      related={[
        { href: "/worth/gold-coins", label: "What gold coins are worth" },
        { href: "/blog/how-to-sell-gold-coins-online", label: "Selling gold coins online" },
        { href: "/calculators/junk-silver", label: "Old US silver coins" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
      ]}
    >
      <BuyingStatus />

      <Section title="Sort them into three groups">
        <Bullets
          items={[
            <>
              <B>Modern bullion.</B> American Eagles, Buffalos and similar coins that say their weight in fine gold. The metal
              sets the price.
            </>,
            <>
              <B>Old gold.</B> US coins dated 1933 or earlier, and old foreign gold. Date, mint mark and condition matter.
            </>,
            <>
              <B>Bars and rounds.</B> Weight and purity are stamped on them. There&apos;s rarely any collector value.
            </>,
          ]}
        />
        <P>
          Anything you can&apos;t place goes with the old gold until someone has looked at it.{" "}
          <A href="/worth/gold-coins">Gold weights for US coins are here</A>.
        </P>
      </Section>

      {price && (
        <Section title="What the gold is worth">
          <Table
            head={["Pure gold", "Value of the gold"]}
            rows={[
              ["1 troy ounce", usd(price.spot)],
              ["1/2 troy ounce", usd(price.spot / 2)],
              ["1/4 troy ounce", usd(price.spot / 4)],
              ["1/10 troy ounce", usd(price.spot / 10)],
              ["1 gram", usd(price.perGram)],
            ]}
            caption={`${price.line} Before fees, not an offer.`}
          />
        </Section>
      )}

      <Section title="Get offers you can compare">
        <P>
          Ask each buyer for a price per coin, not one for the set. Then ask which gold price they&apos;re using. For bullion,
          divide the offer by the gold content to get the share. For an old coin, ask the dealer what grade they&apos;d give it,
          and look up what that coin has sold for in that grade.
        </P>
      </Section>

      <Section title="Before you hand anything over">
        <Bullets
          items={[
            <>Photograph both sides of every coin, and the label if it&apos;s graded.</>,
            <>Write a list with the date, mint mark and weight of each one.</>,
            <>Keep receipts and estate papers. You&apos;ll want them at tax time.</>,
            <>Count the coins with the buyer, both when they take them and when they hand them back.</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
