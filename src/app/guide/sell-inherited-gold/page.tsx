import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/guide/sell-inherited-gold";
const TITLE = "How do you sell inherited gold jewelry?";
const DESCRIPTION =
  "Wait, sort and list everything first. What to do with inherited gold: who decides, what to keep, how to split it fairly, how tax basis works, and when to sell by weight.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const BOX = [
  { item: "14K chain", grams: 18, karat: 14 },
  { item: "Three 14K rings, stones out", grams: 11, karat: 14 },
  { item: "10K class ring, stone out", grams: 9, karat: 10 },
  { item: "18K brooch", grams: 14, karat: 18 },
];

export default async function Page() {
  const price = await getPriceBasis();
  const total = price ? BOX.reduce((s, p) => s + price.melt(p.grams, p.karat), 0) : 0;
  const faqs: Faq[] = [
    {
      question: "Do I pay tax when I sell inherited gold?",
      answer:
        "Often little or none if you sell soon. For inherited property, the IRS generally sets your basis at the fair market value on the date of death, so you're taxed on the change since then, not since the piece was bought. Long-term gains on collectibles can be taxed at up to 28%. Rules have exceptions, so ask a tax professional about your case.",
    },
    {
      question: "Do I need an appraisal?",
      answer:
        "For an estate, a divided inheritance or a piece that may be special, yes. Say it's for estate or fair market value. An insurance appraisal gives a replacement price, which is usually much higher than what you'd be paid. For a plain broken chain, weight and karat are enough.",
    },
    {
      question: "Can I sell before the estate is settled?",
      answer:
        "The executor usually decides, not whoever has the box. Selling early can cause legal trouble and hurt feelings. Ask the executor or the estate's lawyer first.",
    },
    {
      question: "How can we split jewelry fairly in the family?",
      answer:
        "List every piece with its gold content or appraised value, let people say what they'd like to keep, then even out the dollars with cash or other pieces. Agree on one gold price and one date for the whole list so nobody's share shifts while you talk.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Selling inherited gold"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      nextTitle="Not sure what's in the box?"
      answer={
        <>
          Don&apos;t rush it. List and photograph everything, find out who has the right to decide, and let the family choose
          what to keep. Then have old, signed or unusual pieces looked at before you sell the rest by weight. Gold
          doesn&apos;t spoil, and a week of sorting can protect you from a mistake you can&apos;t undo.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.irsBasis, SOURCES.irsCollectibles, SOURCES.bbb]}
      related={[
        { href: "/worth/class-ring", label: "What a class ring is worth" },
        { href: "/worth/gold-coins", label: "What gold coins are worth" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/consult", label: "Talk it through with a person" },
      ]}
    >
      <Section title="Start with a list, not a sale">
        <P>
          Lay everything out on a towel. Take one photo of the whole group and one of each piece beside a ruler. Write down
          any stamp, name, date or inscription, and who remembers wearing it. The list helps with the estate, the insurance
          and the family. It also means nobody has to wonder later what was in the box.
        </P>
        <P>Then make three groups.</P>
        <Bullets
          items={[
            <>
              <B>Keep.</B> Anything someone in the family wants. Ask everyone before you sell, including the people who
              aren&apos;t in the room.
            </>,
            <>
              <B>Have looked at.</B> Coins, watches, signed pieces, anything with real stones, and anything older than you can
              date.
            </>,
            <>
              <B>Sell as gold.</B> Broken chains, single earrings, bent rings and plain pieces nobody will wear.
            </>,
          ]}
        />
      </Section>

      <Section title="What to have looked at before you sell by weight">
        <P>
          A gold buyer prices metal. That&apos;s fair for a broken chain and wrong for a piece with a name on it. Take signed
          jewelry to a jeweler or an auction house, watches to a watch dealer, and coins to a coin dealer. Get two opinions
          when the first one surprises you either way.
        </P>
        <P>
          Leave everything as you found it. Don&apos;t polish the silver, clean the coins or have stones reset. And check
          pockets, boxes and envelopes: receipts and old appraisals are worth as much as a stamp.
        </P>
      </Section>

      {price && (
        <Section title="Work out the gold in the rest">
          <P>
            Weigh each karat by itself, without stones. Here&apos;s an example box. The numbers come from the weights in the
            table and the price below it.
          </P>
          <Table
            head={["Piece", "Weight", "Gold content"]}
            rows={[
              ...BOX.map((p) => [p.item, `${p.grams} g`, usd(price.melt(p.grams, p.karat))]),
              [<B key="t">Total</B>, `${BOX.reduce((s, p) => s + p.grams, 0)} g`, <B key="v">{usd(total)}</B>],
            ]}
            caption={`${price.line} Before fees, not an offer. A buyer pays less.`}
          />
          <P>
            Do yours with the <A href="/gold-calculator">gold calculator</A>. If you want to keep a running list the family can
            see, that&apos;s what our <A href="/family-vault">family ledger</A> is for.
          </P>
        </Section>
      )}

      <Section title="Keep these records for tax">
        <P>
          Write down the date of death and the gold price that day, or keep the estate appraisal. That figure is usually your
          starting point for tax, called your basis. Keep the bill of sale too. If the estate filed a tax return, the executor
          may have to give you the value to use. This is general information, not tax advice.
        </P>
      </Section>

      <Section title="When you're ready to sell">
        <P>
          Get at least two written offers, piece by piece, on the same day. Don&apos;t accept one price for the box.{" "}
          <A href="/learn/comparing-gold-offers">How to compare gold offers</A> has the questions to ask. And if you change
          your mind about a ring on the way to the counter, that&apos;s allowed.
        </P>
      </Section>
    </PageFrame>
  );
}
