import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GoldCalc } from "@/components/GoldCalc";
import { WebApplicationJsonLd } from "@/components/JsonLd";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { SITE, pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/calculators/dental";
const DESCRIPTION =
  "Dental gold isn't stamped, so its value is a range. Enter the weight of a crown or bridge and see the gold in it at 40%, 60% and 75% gold, with the price and date used.";
export const metadata = pageMeta(PATH, "Dental Gold Calculator: How Much Is a Gold Crown Worth?", DESCRIPTION);

const LEVELS = [
  { label: "40% gold", purity: 0.4 },
  { label: "60% gold", purity: 0.6 },
  { label: "75% gold", purity: 0.75 },
];
const CROWN = 3;

export default async function DentalPage() {
  const price = await getPriceBasis();
  const at = (grams: number, purity: number) => (price ? grams * purity * price.perGram : 0);

  const faqs: Faq[] = [
    {
      question: "How much is a gold crown worth?",
      answer: price
        ? `At ${usd(price.spot)} a troy ounce on ${price.date}, a crown with ${CROWN} grams of metal holds ${usd(at(CROWN, 0.4))} of gold if the alloy is 40% gold and ${usd(at(CROWN, 0.75))} if it's 75%. That's the gold before fees, not an offer. Only a test shows which alloy you have.`
        : "It depends on the weight of the metal and the alloy, which can run from no gold at all to about three quarters gold. Only a test shows which alloy you have.",
    },
    {
      question: "What karat is dental gold?",
      answer:
        "Dental alloys aren't sold by karat and usually aren't stamped. Dentists group them by precious metal content. High noble alloys are at least 60% gold and platinum-group metals, with at least 40% gold. For comparison, 10K is 41.7% gold and 18K is 75%.",
    },
    {
      question: "Is a silver-colored crown worth anything?",
      answer:
        "Sometimes. Some white crowns are gold mixed with palladium or platinum, and some are base metal with little value. Color doesn't settle it, so have it tested before you throw it away.",
    },
    {
      question: "Do I need to take the tooth or porcelain off first?",
      answer:
        "No, and don't try to break it off at home, because small pieces of metal get lost. Just remember that tooth, cement and porcelain add weight that isn't gold. Ask the buyer how they'll allow for it.",
    },
    {
      question: "Can I keep my old crown when the dentist replaces it?",
      answer:
        "Ask before the work starts. It's a fair question to ask your dentist, and it's easier to answer before the crown comes off than after.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Dental gold calculator"
      parent={{ name: "Calculators", path: "/calculators" }}
      title="How much is dental gold worth?"
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        price ? (
          <>
            A crown with {CROWN} grams of metal holds about {usd(at(CROWN, 0.4), 0)} to {usd(at(CROWN, 0.75), 0)} of gold,
            using a gold price of {usd(price.spot)} an ounce on {price.date}. The range is wide because dental gold
            isn&apos;t stamped and alloys differ. Some crowns have no gold at all. This is before fees, not an offer.
          </>
        ) : (
          <>
            Dental gold isn&apos;t stamped and alloys differ, so its value is a range until someone tests it. Enter the
            weight below to see the gold content at three common levels, before fees.
          </>
        )
      }
      faqs={faqs}
      faqTitle="Dental gold questions"
      sources={[SOURCES.ada, SOURCES.nist, SOURCES.bbb]}
      related={[
        { href: "/sell-dental-gold", label: "How to sell dental gold" },
        { href: "/calculators/scrap", label: "Scrap gold calculator" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
      ]}
    >
      <WebApplicationJsonLd name="Dental gold calculator" description={DESCRIPTION} url={`${SITE}${PATH}`} />
      <GoldCalc
        options={LEVELS}
        start={1}
        startGrams={CROWN}
        purityLabel="Share of the metal that's gold (a guess until it's tested)"
      />

      <Section title="Why nobody can tell you the exact number from a photo">
        <P>
          Jewelry carries a stamp. Dental work doesn&apos;t. The American Dental Association sorts casting alloys by how
          much precious metal they hold, and the groups are far apart.
        </P>
        <Table
          text
          head={["Group", "What's in it"]}
          rows={[
            ["High noble", "At least 60% gold and platinum-group metals, with at least 40% gold"],
            ["Noble", "At least 25% gold and platinum-group metals, which can be mostly palladium"],
            ["Mostly base metal", "Less than 25% precious metal, sometimes none"],
          ]}
          caption="From the American Dental Association's classification of casting alloys."
        />
        <P>
          Your dental records may name the alloy. If the office that placed the crown can look it up, you&apos;ll know more
          than most sellers do.
        </P>
      </Section>

      {price && (
        <Section title="A worked example">
          <Worked
            title={`One crown, ${CROWN} grams of metal, 60% gold`}
            lines={[
              [`${CROWN} g × 60%`, `${(CROWN * 0.6).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}`, `${((CROWN * 0.6) / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(at(CROWN, 0.6))} of gold`],
            ]}
            note={`${price.line} Gold only. Palladium and platinum in the alloy can add value, and a careful buyer will count them.`}
          />
        </Section>
      )}

      <Section title="Before you sell it">
        <Bullets
          items={[
            <>
              <B>Weigh it, and write down what&apos;s attached.</B> A crown with half a tooth in it isn&apos;t {CROWN} grams
              of metal.
            </>,
            <>
              <B>Keep it apart from jewelry.</B> A mixed bag gets priced as one unknown.
            </>,
            <>
              <B>Ask how it will be tested.</B> A surface test can miss what&apos;s underneath. For several pieces, ask
              whether the buyer melts them into one bar and tests that, and whether you get the result in writing.
            </>,
            <>
              <B>Ask which metals you&apos;ll be paid for.</B> Some buyers price only the gold and say nothing about the
              palladium or platinum.
            </>,
          ]}
        />
        <P>
          <A href="/sell-dental-gold">How to sell dental gold</A> covers the steps in order.
        </P>
      </Section>
    </PageFrame>
  );
}
