import { A, B, Bullets, P, PageFrame, Section, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

const PATH = "/sell-dental-gold";
const TITLE = "How to sell dental gold";
const DESCRIPTION =
  "Old crowns and bridges have no stamp, so a sale depends on the test. How to get crowns back from a dentist, what to tell a buyer, and the questions that protect you.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "Can I keep my old gold crown?",
    answer:
      "Ask before the appointment. Many dentists will give a removed crown back to you if you say you want it. Once it goes in the office's scrap jar, it's hard to get back.",
  },
  {
    question: "Do I have to remove the tooth or porcelain?",
    answer:
      "No, and don't use a hammer or acid at home. Ask the buyer how they want it. Do tell them it's there, because tooth and porcelain weigh something and aren't gold.",
  },
  {
    question: "Is every gold-colored crown gold?",
    answer:
      "No. Some are alloys with little gold or none, and some white crowns hold a lot. Color doesn't tell you. A test does.",
  },
  {
    question: "Who buys dental gold?",
    answer:
      "Refiners, some gold buyers and some jewelers. Refiners often pay for platinum and palladium as well as gold, but may have a minimum lot and a fee. Ask each one what metals they pay for.",
  },
];

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Sell dental gold"
      parent={{ name: "Sell", path: "/sell" }}
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Dental gold has no stamp, so nobody can price it properly without testing it. Weigh what you have, keep each
          person&apos;s pieces apart, and ask a buyer how they test and which metals they pay for. One crown is a small sale. A
          fee can take most of it, so ask about minimums first.
        </>
      }
      faqs={FAQS}
      sources={[SOURCES.ada]}
      related={[
        { href: "/calculators/dental", label: "How much dental gold is worth" },
        { href: "/guide/how-to-sell-scrap-gold", label: "Selling scrap gold" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
      ]}
    >
      <BuyingStatus />

      <Section title="What's in a crown">
        <P>
          The American Dental Association sorts dental alloys by how much precious metal they hold. The group tells you far more
          than the color does.
        </P>
        <Bullets
          items={[
            <>
              <B>High noble:</B> at least 60% gold and platinum-group metals, with at least 40% gold.
            </>,
            <>
              <B>Noble:</B> at least 25% gold and platinum-group metals. The gold itself may be a small part.
            </>,
            <>
              <B>Mostly base metal:</B> less than 25%. Usually not worth selling.
            </>,
          ]}
        />
        <P>
          Your dentist&apos;s records may name the alloy. If they do, the <A href="/calculators/dental">dental calculator</A> can
          give you a much closer figure.
        </P>
      </Section>

      <Section title="Before you sell">
        <Bullets
          ordered
          items={[
            <>Rinse the pieces, let them dry, and put them in a small bag with a label.</>,
            <>Weigh them in grams. Note that tooth or porcelain is attached if it is.</>,
            <>Work out a low and a high figure for the gold, since you don&apos;t know the alloy yet.</>,
            <>Ask for the test result in writing, metal by metal.</>,
          ]}
        />
      </Section>

      <Section title="Questions for the buyer">
        <Bullets
          items={[
            <>Is there a minimum weight or a flat fee?</>,
            <>Do you melt the lot before testing? If so, you can&apos;t get the pieces back, so agree on terms first.</>,
            <>Do you pay for platinum and palladium?</>,
            <>What share of each metal&apos;s value do I receive?</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
