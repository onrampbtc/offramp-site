import { A, B, Bullets, P, PageFrame, Section, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

const PATH = "/sell";
const TITLE = "How to sell your gold";
const DESCRIPTION =
  "What to do before you sell gold to anyone: find out what you have, work out what the gold is worth, get offers you can compare, and know what each kind of buyer needs from you.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "What can be sold as gold?",
    answer:
      "Karat gold in any condition: rings, chains, bracelets, single earrings, coins, bars, dental gold and broken pieces. Plated and gold-filled pieces hold very little gold, and many buyers won't take them.",
  },
  {
    question: "Do I need ID to sell gold?",
    answer:
      "Expect to be asked for it. Many states and cities require buyers of used gold to record who sold it to them, so bring a government photo ID and be ready to sign that the gold is yours to sell.",
  },
  {
    question: "Is it better to sell gold locally or by mail?",
    answer:
      "Local lets you watch the test and leave with your gold. Mail can reach more buyers, but your gold is out of your hands while you decide. Get a local offer first even if you plan to mail it, so you have a number to compare.",
  },
  {
    question: "How will a buyer pay me?",
    answer:
      "It varies: cash, a check or a bank transfer. Before you agree, ask any buyer how and when you'd be paid and what paperwork you'd get.",
  },
];

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Sell gold"
      eyebrow="Selling gold"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Find out what you have, work out what the gold in it is worth, and set aside anything that&apos;s worth more whole.
          Then get at least two written offers on the same day and compare the share each one pays. Do it in that order and
          you&apos;ll know a fair offer when you hear one.
        </>
      }
      faqs={FAQS}
      sources={[SOURCES.bbb]}
      related={[
        { href: "/how-it-works", label: "How testing and offers work" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/austin", label: "Our Austin office" },
        { href: "/faq", label: "FAQ" },
      ]}
    >
      <BuyingStatus />

      <Section title="Start with what you have">
        <Bullets
          items={[
            <>
              <A href="/sell-jewelry">
                <B>Gold jewelry</B>
              </A>
              : rings, chains, bracelets and broken pieces, and how to tell which ones to sell as gold.
            </>,
            <>
              <A href="/sell-coins">
                <B>Gold coins and bars</B>
              </A>
              : when a coin is just gold and when it isn&apos;t.
            </>,
            <>
              <A href="/sell-dental-gold">
                <B>Dental gold</B>
              </A>
              : crowns, bridges and inlays, with no stamp to go by.
            </>,
            <>
              <A href="/guide/how-to-sell-scrap-gold">
                <B>Scrap gold</B>
              </A>
              : a mixed bag, sorted so you&apos;re paid for all of it.
            </>,
            <>
              <A href="/guide/sell-inherited-gold">
                <B>Inherited gold</B>
              </A>
              : what to do before anyone sells anything.
            </>,
          ]}
        />
      </Section>

      <Section title="Then find out what the gold is worth">
        <P>
          You need two numbers, the weight in grams and the karat. The <A href="/gold-calculator">gold calculator</A> turns them
          into the value of the gold and shows the price and date it used. If you can&apos;t read the stamp,{" "}
          <A href="/ask">take a photo of it</A> or <A href="/appraise">ask a person</A>.
        </P>
        <P>
          That number is the gold content before fees. No buyer pays all of it, because testing, refining and a margin come
          out. It&apos;s the yardstick you hold offers against.
        </P>
      </Section>

      <Section title="Choose how to sell">
        <Bullets
          items={[
            <>
              <B>In person.</B> A jeweler, coin dealer or pawn shop can weigh and test in front of you. You can say no and be
              home in ten minutes.
            </>,
            <>
              <B>By mail.</B> Read the terms first: who insures the package, how the gold comes back if you decline, and who
              pays for that.
            </>,
            <>
              <B>To a private buyer or at auction.</B> Better for signed jewelry, watches and rare coins, where the piece is
              worth more than the metal. Slower, and fees apply.
            </>,
          ]}
        />
        <P>
          <A href="/blog/best-place-to-sell-gold">Best place to sell gold</A> compares them for different pieces.
        </P>
      </Section>

      <Section title="Don't sell today if">
        <Bullets
          items={[
            <>someone else in the family has a say and hasn&apos;t been asked,</>,
            <>the piece has a maker&apos;s name you haven&apos;t looked up,</>,
            <>the buyer won&apos;t write the offer down, or</>,
            <>you feel rushed. Gold keeps.</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
