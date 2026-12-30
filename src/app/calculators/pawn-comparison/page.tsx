import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { GoldCalc } from "@/components/GoldCalc";
import { WebApplicationJsonLd } from "@/components/JsonLd";
import { getPriceBasis, usd } from "@/lib/melt";
import { SITE, pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/calculators/pawn-comparison";
const DESCRIPTION =
  "Got a gold offer from a pawn shop, jeweler or mail-in buyer? Enter the weight, karat and offer to see what share of the gold you'd be paid.";
export const metadata = pageMeta(PATH, "Is My Gold Offer Fair? Pawn Shop Offer Calculator", DESCRIPTION);

const GRAMS = 20;
const OFFERS = [0.4, 0.6, 0.8];

export default async function OfferPage() {
  const price = await getPriceBasis();
  const content = price ? price.melt(GRAMS, 14) : 0;

  const faqs: Faq[] = [
    {
      question: "How do I know if a pawn shop's gold offer is fair?",
      answer:
        "Divide the offer by the gold content of the piece. That gives you the share you're being paid. Then get the same share from at least one other buyer on the same day. There's no official fair number, so the comparison is what tells you.",
    },
    {
      question: "Why is a pawn shop's offer lower than the calculator?",
      answer:
        "The calculator shows all the gold in the piece. A shop has to test it, pay to have it refined, carry the risk that the price falls, and make a profit. A shop may also be quoting a loan against the piece instead of buying it, so ask which one it is.",
    },
    {
      question: "Can I use this for a jeweler or a mail-in buyer?",
      answer:
        "Yes. The math doesn't care who made the offer. Take off any fee, shipping charge or minimum before you type the offer in, so you're comparing what you'd really receive.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Check an offer"
      parent={{ name: "Calculators", path: "/calculators" }}
      title="Is that gold offer fair? Check it against the gold"
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          Enter the karat, the weight and the offer. You&apos;ll see what share of the gold you&apos;d be paid. No buyer pays
          100%, because testing, refining and profit come out of it. The share is how you compare a pawn shop, a jeweler and
          a mail-in buyer fairly.
        </>
      }
      faqs={faqs}
      faqTitle="Questions about offers"
      sources={[SOURCES.bbb, SOURCES.nist]}
      related={[
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/guide/pawn-shop-gold-prices", label: "How pawn shops price gold" },
        { href: "/blog/best-place-to-sell-gold", label: "Best place to sell gold" },
      ]}
    >
      <WebApplicationJsonLd name="Gold offer calculator" description={DESCRIPTION} url={`${SITE}${PATH}`} />
      <GoldCalc offer startGrams={GRAMS} />

      {price && (
        <Section title="What the share looks like in dollars">
          <P>
            Take {GRAMS} grams of 14K. It holds {usd(content)} of gold. Here&apos;s what three offers would leave you with.
            These are examples of the math, not claims about what any kind of buyer pays.
          </P>
          <Table
            head={["Share of the gold", "You're paid", "The buyer keeps"]}
            rows={OFFERS.map((o) => [`${o * 100}%`, usd(content * o), usd(content * (1 - o))])}
            caption={price.line}
          />
        </Section>
      )}

      <Section title="Before you say yes at the counter">
        <Bullets
          items={[
            <>
              <B>Watch the scale.</B> Ask for the weight in grams and write it down. The Better Business Bureau suggests a
              scale certified by your state&apos;s weights and measures office.
            </>,
            <>
              <B>Ask which karat they priced.</B> If your 14K was priced as 10K, the share will look low here for that
              reason.
            </>,
            <>
              <B>Get it in writing, piece by piece.</B> Weight, karat and price for each one.
            </>,
            <>
              <B>Leave with the paper.</B> A fair offer will survive a second quote.
            </>,
          ]}
        />
        <P>
          <A href="/learn/comparing-gold-offers">How to compare gold offers</A> has the full list, including what to ask a
          mail-in buyer before you ship.
        </P>
      </Section>
    </PageFrame>
  );
}
