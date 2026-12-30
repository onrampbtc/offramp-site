import { A, Bullets, PageFrame, Section, type Faq } from "@/components/Article";
import { InquiryForm } from "@/components/InquiryForm";
import { pageMeta } from "@/lib/routes";

/* The human door, for people who would rather describe their gold, or send
   a photo, than fill in karats and grams. */

const PATH = "/appraise";
const TITLE = "Send a photo of your gold and ask a person";
const DESCRIPTION =
  "Not sure what you have? Send a photo or a note about your gold jewelry, coins or scrap. A person replies with what the gold in it may be worth, or a question. Free, no account.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "Is this a formal appraisal?",
    answer:
      "No. It's a person's read of your photo and note, and an estimate of the gold content. For insurance, an estate or a court, you need a written appraisal from a qualified appraiser.",
  },
  {
    question: "Can you tell from a photo if gold is real?",
    answer:
      "No. A photo can show a stamp, wear and construction, which are good clues. Only a test of the metal settles it, and we'll tell you when a piece needs one.",
  },
  {
    question: "What happens to my photos?",
    answer:
      "They're stored privately and used to answer you. We don't publish them. Email us if you'd like them deleted.",
  },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  return (
    <PageFrame
      path={PATH}
      crumb="Send a photo"
      eyebrow="Ask a person"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          Tell us what you have in your own words and add a photo if you can. A person reads it and replies by email with what
          the gold may be worth, or with a question. It&apos;s an estimate of the gold content, not an offer or a formal
          appraisal. It&apos;s free.
        </>
      }
      faqs={FAQS}
      related={[
        { href: "/ask", label: "Read a stamp from a photo" },
        { href: "/gold-calculator", label: "Gold calculator" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/consult", label: "Book a free call" },
      ]}
    >
      <div className="mt-10">
        <InquiryForm page={from ? `appraise?from=${from}` : "appraise"} />
      </div>
      <Section title="What helps us most">
        <Bullets
          items={[
            <>A close, sharp photo of the stamp inside the ring or on the clasp.</>,
            <>The weight in grams. A kitchen scale is fine.</>,
            <>One photo of the whole piece beside a coin or ruler.</>,
            <>Anything you know about it: whose it was, where it was bought, about when.</>,
          ]}
        />
        <p className="mt-4 font-body text-base text-ink-2">
          Have the karat and weight already? The <A href="/gold-calculator">calculator</A> answers right away.
        </p>
      </Section>
    </PageFrame>
  );
}
