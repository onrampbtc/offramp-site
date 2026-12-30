import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/worth/18k-bracelet-or-watch";
const TITLE = "How much is an 18K gold bracelet or watch worth?";
const DESCRIPTION =
  "An 18K bracelet is worth at least its gold. A watch often isn't mostly gold by weight, and a good one is worth more whole. See the value by weight and what to check first.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const BRACELET = 40;
const WATCH = 90;
const OTHER = 35;
const WEIGHTS = [10, 20, 30, 40, 60, 80, 100];

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "How do I know a bracelet is 18K?",
      answer:
        "Look on the clasp and the tongue for 18K or 750. European pieces often use 750 with no K. If you see 18K with GP, GEP or HGE after it, the bracelet is plated and the figures here don't apply.",
    },
    {
      question: "Can I take the gold case off my watch and sell it?",
      answer:
        "You can, but don't do it before you know what the whole watch is worth. A case without its movement has lost any value it had as a watch, and you can't undo it.",
    },
    {
      question: "Does a watch that doesn't run still have value?",
      answer:
        "Yes. The gold is worth the same whether it runs or not. Good movements, dials and bands sell for parts and repair, and a repair may cost less than the value it brings back. Ask a watchmaker first.",
    },
    {
      question: "Is a watch marked 18K gold and steel worth its weight in gold?",
      answer:
        "No. Two-tone watches have gold only in parts, often thin ones such as the bezel, the crown and the center links. The rest is steel. You can't work out the gold from the total weight.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="18K bracelet or watch"
      parent={{ name: "Calculators", path: "/calculators" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        price ? (
          <>
            A {BRACELET} gram solid 18K bracelet holds {usd(price.melt(BRACELET, 18))} of gold, with gold at{" "}
            {usd(price.spot)} a troy ounce on {price.date}. A watch is different: much of its weight isn&apos;t gold, and a
            good one is worth more whole. This is the gold before fees, not an offer. Check the maker before you sell by the
            gram.
          </>
        ) : (
          <>
            An 18K bracelet is worth at least the gold in it, which is three quarters of its weight. A watch is different:
            much of its weight isn&apos;t gold, and a good one is worth more whole.
          </>
        )
      }
      faqs={faqs}
      sources={[SOURCES.ftcGold, SOURCES.ftcMarks, SOURCES.stampTolerance, SOURCES.nist]}
      related={[
        { href: "/calculators/18k", label: "18K gold calculator" },
        { href: "/prices/18k-gold-price-per-gram", label: "18K price per gram" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/appraise", label: "Send a photo to a person" },
      ]}
    >
      {price && (
        <Section title="18K gold by weight">
          <P>Use this for solid bracelets, bangles and bands. For a watch, use only the weight of the gold parts.</P>
          <Table
            head={["Weight of 18K gold", "Gold content"]}
            rows={WEIGHTS.map((w) => [`${w} g`, usd(price.melt(w, 18))])}
            caption={`${price.line} Before fees, not an offer.`}
          />
        </Section>
      )}

      <Section title="Bracelets: solid, hollow or gold over something else">
        <Bullets
          items={[
            <>
              <B>Feel the weight.</B> A wide bangle that weighs very little is hollow. It&apos;s still 18K, just less of it.
            </>,
            <>
              <B>Look for a second metal.</B> Bangles can have steel springs or hinges inside, and those parts aren&apos;t
              gold.
            </>,
            <>
              <B>Look for a name.</B> Bracelets from well-known houses carry a signature, a serial number and a 750 stamp.
              Those sell as jewelry, often for far more than their gold. Get a jewelry valuation first.
            </>,
          ]}
        />
      </Section>

      <Section title="Watches: weigh the gold, not the watch">
        <P>
          The scale counts the movement, the crystal, the dial and any steel. None of that is gold. In this example we assume
          a solid 18K watch on an 18K bracelet weighs {WATCH} grams, and {OTHER} grams of that is everything else. Yours will
          differ, and only a watchmaker can tell you by how much.
        </P>
        {price && (
          <Worked
            title="Whole watch against gold parts"
            lines={[
              ["Weight on the scale", `${WATCH} g`],
              ["Less movement, crystal and other parts (assumed)", `${OTHER} g`],
              [`${WATCH - OTHER} g × 18/24`, `${((WATCH - OTHER) * 0.75).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}, × ${usd(price.spot)}`, `${usd(price.melt(WATCH - OTHER, 18))} of gold`],
            ]}
            note={`Counting the whole ${WATCH} grams as gold would say ${usd(price.melt(WATCH, 18))}, which is ${usd(price.melt(OTHER, 18))} too much. ${price.line}`}
          />
        )}
        <P>
          Read the marks closely. &ldquo;18K gold electroplated&rdquo; and &ldquo;gold filled&rdquo; cases have a layer of
          gold. A mark on the case back may cover only the case, so check the bracelet for its own stamp.
        </P>
      </Section>

      <Section title="The order that protects you">
        <Bullets
          ordered
          items={[
            <>Write down the maker, model, reference and serial numbers. Don&apos;t post the serial number in public.</>,
            <>Find what the same piece sells for used. Look at completed sales, not asking prices.</>,
            <>Ask a watch dealer or jeweler what they&apos;d pay for it whole.</>,
            <>Work out the gold content as above. That&apos;s your floor.</>,
            <>
              Sell by weight only if the gold is worth more than the piece, and{" "}
              <A href="/learn/comparing-gold-offers">compare offers</A> before you do.
            </>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
