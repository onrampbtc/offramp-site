import { PageFrame, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { BUYING_OPEN } from "@/lib/business";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";

export const revalidate = 3600;

const PATH = "/faq";
const TITLE = "Questions about selling gold and Offramp";
const DESCRIPTION =
  "Short answers: whether Offramp is buying gold, what an estimate means, how the photo reader works, what to do with unmarked pieces, and how to reach a person in Austin.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "Is Offramp buying gold now?",
      answer: BUYING_OPEN
        ? "Yes, by mail and by appointment in Austin. Tell us what you have first, and we'll write back with the terms before you send or bring anything."
        : "Not yet. You can use the calculators, ask a person about what you have, or join the waiting list, and we'll write when mail-in opens. Please don't mail us anything.",
    },
    {
      question: "What does the estimate on this site mean?",
      answer: `It's the value of the gold in your piece at the price and date shown, before anyone's fees. It isn't an offer.${
        price
          ? ` For example, 10 grams of 14K held ${usd(price.melt(10, 14))} of gold on ${price.date}, with gold at ${usd(price.spot)} a troy ounce.`
          : ""
      } A buyer pays less than that, because testing, refining and a margin come out of it.`,
    },
    {
      question: "How does the photo reader work?",
      answer:
        "It reads the stamp in your picture, such as 14K, 585 or 750. You confirm what it read and add the weight. It never sets a price, and it can't tell whether a stamp is true.",
    },
    {
      question: "What if my gold has no stamp?",
      answer:
        "It may still be gold. Stamps wear off, and many older and handmade pieces never had one. Keep unmarked pieces separate and have them tested. Our page on gold stamps lists the marks to look for.",
    },
    {
      question: "How do I weigh gold at home?",
      answer:
        "Use a digital scale set to grams. Weigh each karat on its own, and leave out stones if you can. A troy ounce is 31.1035 grams, which is more than a kitchen ounce, so grams save you from mixing the two up.",
    },
    {
      question: "Do you give prices for diamonds, watches or rare coins?",
      answer:
        "No. We work with gold content. If a piece looks like it's worth more whole, we'll say so and suggest a jeweler, a watch dealer or a coin dealer.",
    },
    {
      question: "Does it cost anything to ask?",
      answer:
        "No. The calculators, the photo reader, a note to a person and the 15 minute call are free, and you don't have to sell anything.",
    },
    {
      question: "Where are you, and when can I call?",
      answer:
        "The office is at 500 W 2nd St Ste 1900, Austin, TX 78701, by appointment only. Call or text (512) 983-5997 Monday to Friday, 9 to 5 Central, or write to hello@offrampgold.com.",
    },
    {
      question: "Do you have reviews?",
      answer:
        "No. Offramp is new and has no customer reviews yet, so we don't show any. Our reviews page says what you can check for yourself instead.",
    },
  ];
  return (
    <PageFrame
      path={PATH}
      crumb="FAQ"
      eyebrow="FAQ"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Offramp helps you find out what your gold is worth and answers questions about selling it. Estimates here are the
          value of the gold before fees, never an offer. Below are the questions people ask first. If yours isn&apos;t here, a
          person will answer it.
        </>
      }
      faqs={faqs}
      faqTitle="Short answers"
      nextTitle="Didn't find your question?"
      related={[
        { href: "/how-it-works", label: "How selling gold works" },
        { href: "/learn", label: "Learn" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/reviews", label: "Reviews" },
      ]}
    >
      <BuyingStatus />
    </PageFrame>
  );
}
