import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/guide/pawn-shop-gold-prices";
const TITLE = "How much do pawn shops pay for gold?";
const DESCRIPTION =
  "Pawn shops pay a share of the gold content, and each shop sets its own. How to work out the share you're offered, why it's below the market price, and what to say at the counter.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const G = 20;

export default async function Page() {
  const price = await getPriceBasis();
  const content = price ? price.melt(G, 14) : 0;
  const faqs: Faq[] = [
    {
      question: "How much does a pawn shop pay for a gram of 14K gold?",
      answer: price
        ? `There's no set price. A gram of 14K held ${usd(price.melt(1, 14))} of gold on ${price.date}, with gold at ${usd(price.spot)} an ounce. The shop offers some share of that. Ask for its price per gram for 14K, divide by the gold content, and you have the share.`
        : "There's no set price. Work out the gold content of a gram at the day's price, ask the shop for its price per gram for 14K, and divide. That's the share it pays.",
    },
    {
      question: "Is pawning the same as selling?",
      answer:
        "No. Pawning is a loan. You leave the gold as security, and you get it back if you repay the loan and the charges on time. Selling is final. A shop may offer different amounts for each, so say which one you want.",
    },
    {
      question: "Can you negotiate with a pawn shop?",
      answer:
        "Usually, yes. It works best when you know the weight, the karat and the gold content, and have another offer in writing. Ask what share of the gold they're paying and let them answer first.",
    },
    {
      question: "Do pawn shops test gold?",
      answer:
        "Yes, most do, often with acid on a stone or an electronic tester. Ask to watch. If they price your 14K as 10K, ask them to test it again.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Pawn shop gold prices"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          A pawn shop pays a share of the gold in your piece, and every shop sets its own. We haven&apos;t found a current,
          independent survey of those shares, so we don&apos;t quote one. You can find yours in a minute: divide the offer by the
          gold content. Then ask a second buyer the same day.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.bbb, SOURCES.nist]}
      related={[
        { href: "/calculators/pawn-comparison", label: "Check a pawn shop's offer" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/blog/best-place-to-sell-gold", label: "Best place to sell gold" },
        { href: "/prices/14k-gold-price-per-gram", label: "14K price per gram" },
      ]}
    >
      {price && (
        <Section title="Find the share you're being offered">
          <P>
            Say you bring in {G} grams of 14K. It holds {usd(content)} of gold at {usd(price.spot)} an ounce. The table turns an
            offer into a share. Find the line closest to yours. The offers are examples, not a claim about what shops pay.
          </P>
          <Table
            head={["If the offer is", "Per gram", "You're paid this share"]}
            rows={[0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((s) => [usd(content * s, 0), usd((content * s) / G), `${s * 100}%`])}
            caption={price.line}
          />
          <P>
            Your piece won&apos;t be exactly {G} grams, so put your own numbers in the{" "}
            <A href="/calculators/pawn-comparison">offer calculator</A>.
          </P>
        </Section>
      )}

      <Section title="Why the offer is below the market price">
        <P>
          The market price is for pure gold in large bars. A shop is buying a few grams of alloy that it has to test, hold and
          sell on. It pays for rent and staff, a refiner takes a fee, and the price of gold can fall before the shop is paid.
          Then it needs a profit. That&apos;s all normal. What isn&apos;t fixed is how much of your gold goes to it.
        </P>
        <P>
          Gold may also be a sideline for the shop. A counter that sees a lot of gold can often work on a thinner margin than
          one that sees a ring a week. It&apos;s worth asking how often they buy it.
        </P>
      </Section>

      <Section title="What to say at the counter">
        <Bullets
          ordered
          items={[
            <>
              <B>&ldquo;I&apos;m selling, not pawning.&rdquo;</B> It saves you from comparing a loan with a sale.
            </>,
            <>
              <B>&ldquo;Can I see the weight in grams?&rdquo;</B> Write it down. Compare it with your own.
            </>,
            <>
              <B>&ldquo;What do you pay per gram for 14K today?&rdquo;</B> Ask per karat, not for the pile.
            </>,
            <>
              <B>&ldquo;Is that after any fees?&rdquo;</B> You want the amount you&apos;d walk out with.
            </>,
            <>
              <B>&ldquo;Would you write that down for me?&rdquo;</B> Then thank them and get one more.
            </>,
          ]}
        />
      </Section>

      <Section title="When a pawn shop makes sense">
        <P>
          You need money today, the amount is small, or you want a loan and mean to come back for the piece. Speed has a value
          and only you can put a number on it. Knowing the share you&apos;re giving up lets you decide with your eyes open. If
          you have a few days, ask a jeweler and a coin dealer too, and see{" "}
          <A href="/blog/best-place-to-sell-gold">where else you can sell gold</A>.
        </P>
      </Section>
    </PageFrame>
  );
}
