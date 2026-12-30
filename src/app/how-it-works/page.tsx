import { A, B, Bullets, P, PageFrame, Section, Worked, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/how-it-works";
const TITLE = "How does selling gold work?";
const DESCRIPTION =
  "From a photo to an offer: how a gold estimate is made, what weighing and testing prove, what a proper offer should show, and what Offramp does and doesn't do today.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "Does the photo reader price my gold?",
    answer:
      "No. It reads the stamp, such as 14K or 585. You confirm it and add the weight, and simple math gives the gold content. The reader never sets a price, and a stamp isn't proof, so testing still matters.",
  },
  {
    question: "Why can the final figure differ from my estimate?",
    answer:
      "Three reasons: your scale and the buyer's differ, stones or solder were counted as gold, or the metal tests lower than its stamp. The gold price may have moved too. Ask to see which one it was.",
  },
  {
    question: "Does testing damage the piece?",
    answer:
      "It can leave a small mark. A stone test rubs off a trace of metal, and acid is used on that trace. Some machines read the surface and leave nothing. Ask which test will be used before you agree to it.",
  },
  {
    question: "Do I have to sell after an estimate?",
    answer:
      "No. An estimate isn't an offer from us, and asking for one doesn't commit you to anything.",
  },
];

export default async function Page() {
  const price = await getPriceBasis();
  return (
    <PageFrame
      path={PATH}
      crumb="How it works"
      eyebrow="How it works"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Someone weighs your gold, tests how pure it is, and works out what the gold is worth that day. Then the buyer names
          the share they&apos;ll pay. You can do the first estimate at home from the stamp and a kitchen scale. Only a test
          settles the purity, and only a written offer settles the price.
        </>
      }
      faqs={FAQS}
      sources={[SOURCES.stampTolerance, SOURCES.bbb]}
      related={[
        { href: "/learn/how-gold-is-priced", label: "How gold is priced" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/about", label: "Who we are" },
      ]}
    >
      <BuyingStatus />

      <Section title="1. Estimate it at home">
        <P>
          Find the stamp, weigh the piece in grams, and put both into the <A href="/gold-calculator">calculator</A>. Or{" "}
          <A href="/ask">photograph the stamp</A> and we&apos;ll read it for you.
        </P>
        {price && (
          <Worked
            title="An 8 gram ring stamped 14K"
            lines={[
              ["Pure gold in it", `${((8 * 14) / 24).toFixed(2)} g`],
              ["Gold content", usd(price.melt(8, 14))],
            ]}
            note={`${price.line} Before fees, not an offer.`}
          />
        )}
      </Section>

      <Section title="2. Have it weighed and tested">
        <P>
          Weighing should happen on a scale you can see, one karat at a time, without stones. Testing shows whether the metal
          matches its stamp. If you&apos;re in the room, watch. If you&apos;re not, ask how the buyer shows you the result.
        </P>
      </Section>

      <Section title="3. Get an offer you can check">
        <P>A proper offer is written down and shows its work. Look for these on any buyer&apos;s offer, ours included.</P>
        <Bullets
          items={[
            <>The weight and the tested karat of each piece.</>,
            <>The gold price used, with the date.</>,
            <>The gold content, and the share of it you&apos;d be paid.</>,
            <>Every fee, by name, or the word &ldquo;none.&rdquo;</>,
            <>How long the offer stands, how you&apos;d be paid, and how your gold comes back if you say no.</>,
          ]}
        />
      </Section>

      <Section title="4. Decide in your own time">
        <P>
          Compare it with a second offer from the same day. <A href="/learn/comparing-gold-offers">The method is here</A>. If
          you keep the gold, you&apos;ve lost nothing and you know what you own.
        </P>
      </Section>

      <Section title="What we do today">
        <Bullets
          items={[
            <>
              <B>Estimates.</B> The calculators and the photo reader are free, with no account.
            </>,
            <>
              <B>Answers from a person.</B> <A href="/appraise">Send a photo or a note</A>, or{" "}
              <A href="/consult">book a free 15 minute call</A>.
            </>,
            <>
              <B>A list for the family.</B> The <A href="/family-vault">gold ledger</A> keeps track of who has what.
            </>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
