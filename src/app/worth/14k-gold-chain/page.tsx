import { A, B, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/worth/14k-gold-chain";
const TITLE = "How much is a 14K gold chain worth?";
const DESCRIPTION =
  "A 14K gold chain is worth its weight in 14K gold unless a buyer wants it as jewelry. See the gold content by weight, a worked example, and how to spot hollow and gold-filled chains.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const WEIGHTS = [3, 5, 10, 15, 22, 30, 50, 100];
const G = 22;

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "Does the length or width of a chain set its value?",
      answer:
        "Only through the weight. Two chains can look the same and weigh very different amounts, because one is solid and the other is hollow. Put it on a scale before you guess from a photo.",
    },
    {
      question: "Is a broken 14K chain worth less?",
      answer:
        "Not for its gold. A snapped chain holds the same gold as one that closes, as long as you kept all the pieces. It's worth less as jewelry, which matters only if someone would have bought it to wear.",
    },
    {
      question: "My chain says 14K but the clasp looks different. Is it real?",
      answer:
        "Check both. Clasps get replaced, so the stamp may describe the clasp and not the chain. Look for a second stamp near the other end, and ask for the links to be tested as well as the clasp.",
    },
    {
      question: "What does 14K 1/20 GF mean on a chain?",
      answer:
        "Gold filled. A layer of 14K gold makes up at least a twentieth of the metal's weight, and the rest is another metal. The table on this page is for solid karat gold, so it doesn't apply.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="14K gold chain"
      parent={{ name: "Calculators", path: "/calculators" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        price ? (
          <>
            A {G} gram 14K gold chain holds {usd(price.melt(G, 14))} of gold, or {usd(price.melt(1, 14))} a gram, with gold
            at {usd(price.spot)} a troy ounce on {price.date}. That&apos;s the full value of the gold, not an offer, and a
            buyer pays less. Weigh yours, because look-alike chains can differ a lot.
          </>
        ) : (
          <>
            A 14K gold chain is worth its weight times 14/24 times the price of gold, less what a buyer keeps. Weigh it
            first, because chains that look alike can differ a lot.
          </>
        )
      }
      faqs={faqs}
      sources={[SOURCES.ftcGold, SOURCES.nist, SOURCES.bbb]}
      related={[
        { href: "/calculators/14k", label: "14K gold calculator" },
        { href: "/prices/14k-gold-price-per-gram", label: "14K price per gram" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/sell-jewelry", label: "Selling gold jewelry" },
      ]}
    >
      {price && (
        <Section title="Value of the gold by weight">
          <Table
            head={["Chain weight", "Gold content at 14K"]}
            rows={WEIGHTS.map((w) => [`${w} g`, usd(price.melt(w, 14))])}
            caption={`${price.line} Before fees, not an offer.`}
          />
          <Worked
            title={`The math for a ${G} gram chain`}
            lines={[
              [`${G} g × 14/24`, `${((G * 14) / 24).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}`, `${((G * 14) / 24 / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(price.melt(G, 14))} of gold`],
            ]}
          />
        </Section>
      )}

      <Section title="Why you can't tell from a picture">
        <P>
          A chain&apos;s value is almost all weight, and weight is the thing a photo hides. Three things fool people.
        </P>
        <Bullets
          items={[
            <>
              <B>Hollow links.</B> Many rope and Cuban-style chains are made from tubes, which makes them wide and light. The
              FTC&apos;s rules say a seller can&apos;t call a hollow piece solid gold without saying it&apos;s hollow, but
              nobody tells you when you inherit one. A chain that dents easily or feels light for its size is often hollow.
            </>,
            <>
              <B>Gold filled and plated chains.</B> They&apos;re the right color and often carry a karat number. Read the
              letters after it. GF, GP, GEP, HGE and RGP all mean a layer over another metal.
            </>,
            <>
              <B>Silver under gold.</B> A 925 stamp means sterling silver, whatever the color. Gold over sterling is called
              vermeil.
            </>,
          ]}
        />
      </Section>

      <Section title="How to weigh a chain at home">
        <Bullets
          ordered
          items={[
            <>Set a small digital scale to grams. Kitchen scales that read to 1 gram are fine for a heavy chain.</>,
            <>Take off any pendant. Weigh and look up the pendant on its own, since it may be a different karat.</>,
            <>Coil the chain so all of it sits on the plate.</>,
            <>
              Put the weight in the <A href="/calculators/14k">14K calculator</A> and write down the number, the price it
              used and the date.
            </>,
          ]}
        />
      </Section>

      <Section title="When a chain is worth more than its gold">
        <P>
          Most plain chains aren&apos;t. A maker&apos;s name you recognize, an unusual handmade link or real age can change
          that. If you see a name or logo beside the karat stamp, look up what the same chain sells for used, and ask a
          jeweler, before you let anyone price it by the gram.
        </P>
        <P>
          Otherwise, treat it as gold: know the weight, know the gold content, and{" "}
          <A href="/learn/comparing-gold-offers">compare at least two offers</A>.
        </P>
      </Section>
    </PageFrame>
  );
}
