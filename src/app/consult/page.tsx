import { PageFrame, type Faq } from "@/components/Article";
import { ConsultEmbed } from "@/components/ConsultEmbed";
import { PHONE_DISPLAY, TEL_HREF } from "@/lib/business";
import { pageMeta } from "@/lib/routes";

const PATH = "/consult";
const TITLE = "Book a free call about your gold";
const DESCRIPTION =
  "Fifteen minutes with a person in Austin about your gold: what it may be worth, whether it's worth more whole, how to split it in a family, and how to judge an offer. Free.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "What can we talk about?",
    answer:
      "What your pieces may be worth as gold, which ones a jeweler or coin dealer should see, how to share an inheritance fairly, and how to check an offer you already have.",
  },
  {
    question: "Does it cost anything, and do I have to sell?",
    answer: "It's free, and no. You can take what you learn and sell to someone else, or keep everything.",
  },
  {
    question: "Who will I talk to?",
    answer:
      "Michael, the owner, in Austin, Texas. If your question needs a coin specialist, a lawyer or a tax professional, you'll be told so.",
  },
  {
    question: "What should I have ready?",
    answer:
      "Whatever you have. A photo of any stamps and a rough weight in grams help most. If you don't have either, call anyway.",
  },
];

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Free call"
      eyebrow="Free 15 minute call"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          Pick a time below for a 15 minute call with a person in Austin. Bring any question about gold you own or have been
          offered money for. It&apos;s free, and you don&apos;t have to sell anything. We can&apos;t give tax, legal or
          investment advice.
        </>
      }
      faqs={FAQS}
      faqTitle="Before you book"
      related={[
        { href: "/appraise", label: "Send a photo instead" },
        { href: "/gold-calculator", label: "Gold calculator" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
      ]}
    >
      <div className="mt-10">
        <ConsultEmbed />
      </div>
      <p className="mt-6 font-body text-base text-ink-2">
        Would you rather just call or text?{" "}
        <a href={TEL_HREF} className="link whitespace-nowrap">
          {PHONE_DISPLAY}
        </a>
        , Monday to Friday, 9 to 5 Central.
      </p>
    </PageFrame>
  );
}
