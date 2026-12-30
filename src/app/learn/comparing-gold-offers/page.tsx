import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { GRAMS_PER_DWT, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/learn/comparing-gold-offers";
const TITLE = "How do you compare offers for your gold?";
const DESCRIPTION =
  "Turn every offer into one number: the share of the gold content you'd receive after fees. A worked example with two offers, what to ask any buyer, and what to settle before you mail gold.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const G = 22;
const FEE = 45;

export default async function Page() {
  const price = await getPriceBasis();
  const content = price ? price.melt(G, 14) : 0;
  // Two made-up offers, rounded the way a buyer would say them out loud.
  const dwtRate = price ? Math.round(price.melt(GRAMS_PER_DWT, 14) * 0.68) : 0;
  const a = (dwtRate * G) / GRAMS_PER_DWT;
  const bQuote = Math.round((content * 0.7) / 5) * 5;
  const b = bQuote - FEE;
  const share = (x: number) => `${((x / content) * 100).toFixed(1)}%`;

  const faqs: Faq[] = [
    {
      question: "How many offers should I get?",
      answer:
        "At least two, on the same day, for the same pieces. The Better Business Bureau says offers can vary a lot and suggests starting with local quotes even if you plan to sell online, so you have something to compare.",
    },
    {
      question: "What percentage of the gold value is a fair offer?",
      answer:
        "There's no official figure, and we haven't found a current independent survey we'd put our name behind. A large lot of coins or heavy chains should earn a bigger share than one thin ring. Your own second and third quotes are better evidence than any percentage you read online.",
    },
    {
      question: "Should I tell a buyer what someone else offered?",
      answer:
        "Get their number first. Then you can say you have a better one and ask if they'd like to change theirs. If the offer jumps, ask yourself why the first one was so low.",
    },
    {
      question: "What if the buyer says the offer is only good right now?",
      answer:
        "The gold price does move, so an offer can expire. But a buyer who won't put it in writing, or won't let you leave with your gold to think, has told you something. Take your gold and go.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Comparing gold offers"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          Work out the gold content of your pieces first. Then divide each offer, after every fee, by that number. The result
          is the share you&apos;d be paid, and the highest share wins. It works for a pawn shop, a jeweler, a coin dealer or a
          mail-in buyer. It doesn&apos;t work for pieces worth more than their metal.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.bbb, SOURCES.nist]}
      related={[
        { href: "/calculators/pawn-comparison", label: "Offer calculator" },
        { href: "/learn/how-gold-is-priced", label: "How gold is priced" },
        { href: "/blog/best-place-to-sell-gold", label: "Best place to sell gold" },
        { href: "/guide/pawn-shop-gold-prices", label: "How pawn shops price gold" },
      ]}
    >
      {price && (
        <Section title="Two offers that are hard to compare, until you do this">
          <P>
            Say you have a {G} gram 14K chain. It holds {usd(content)} of gold at {usd(price.spot)} an ounce. We made up these
            two offers to show the math.
          </P>
          <Table
            head={["", "Buyer A", "Buyer B"]}
            rows={[
              ["What they said", `${usd(dwtRate, 0)} a pennyweight`, `${usd(bQuote, 0)} for the chain`],
              ["Fees", "None", `${usd(FEE, 0)} for testing and postage`],
              ["What you'd receive", usd(a), usd(b)],
              ["Share of the gold", <B key="a">{share(a)}</B>, <B key="b">{share(b)}</B>],
            ]}
            caption={`${price.line} Buyer A: ${G} grams is ${(G / GRAMS_PER_DWT).toFixed(2)} pennyweight.`}
          />
          <P>
            Buyer B named the bigger figure. {a > b ? "Buyer A pays more." : "After fees, the two are close."} You&apos;d never
            see that from the two quotes alone, because one is per pennyweight and the other has a fee.
          </P>
        </Section>
      )}

      <Section title="Set up the comparison">
        <Bullets
          ordered
          items={[
            <>
              <B>Sort by karat and weigh each group in grams.</B> Don&apos;t let anyone weigh different karats together.
            </>,
            <>
              <B>Work out the gold content</B> with the <A href="/gold-calculator">calculator</A>. Note the price and the date.
            </>,
            <>
              <B>Set aside anything that may be worth more whole:</B> signed jewelry, old coins, antiques, watches.
            </>,
            <>
              <B>Look the buyers up.</B> The Better Business Bureau suggests checking whether your state or city licenses
              precious-metal buyers, and reading complaints before you go.
            </>,
            <>
              <B>Get the quotes on the same day,</B> so a move in the gold price doesn&apos;t blur them.
            </>,
          ]}
        />
      </Section>

      <Section title="Ask every buyer the same questions">
        <Bullets
          items={[
            <>What share of the gold content do you pay, and which gold price are you using?</>,
            <>May I watch you weigh and test it? The Better Business Bureau says it should happen in front of you.</>,
            <>Will you write down the weight, karat and price of each piece before I decide?</>,
            <>What comes off the offer? Ask about testing, melting, postage and minimums by name.</>,
            <>How and when would I be paid?</>,
            <>If I say no, what happens to my gold, how fast, and who pays?</>,
          ]}
        />
        <P>Ask us those questions too, when we&apos;re buying. A straight answer to each one matters more than a slogan.</P>
      </Section>

      <Section title="If the buyer is by mail">
        <P>
          You give up your best protection, which is leaving with your gold. So settle everything before you ship. Weigh and
          photograph each piece. Get the return terms in writing. Know whose insurance covers the package, up to what amount,
          and whether that amount covers the gold inside. Pack a list and keep a copy.
        </P>
        <P>
          Ask what happens at the other end too: how youhow you&apos;ll see the weighingapos;ll see the weighing and testing, and how long
          you&apos;ll have to say no.
        </P>
      </Section>

      <Section title="Signs to walk away">
        <Bullets
          items={[
            <>They won&apos;t say what share they pay, or say it only after you agree.</>,
            <>They name one price for the whole pile.</>,
            <>They take your pieces out of sight.</>,
            <>They buy from a hotel room or a short-term stand. The BBB says these pop-up buyers often pay much less.</>,
            <>They rush you.</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
