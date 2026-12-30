import { A, B, Bullets, P, PageFrame, Section, Worked, type Faq } from "@/components/Article";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/guide/how-to-sell-gold-jewelry";
const TITLE = "How to sell gold jewelry, step by step";
const DESCRIPTION =
  "Six steps to sell gold jewelry for a price you can check: read the stamp, weigh it, work out the gold, pull out what's worth more whole, get two offers, and keep the paperwork.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const G = 5;

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "What if my jewelry has no stamp?",
      answer:
        "It may still be gold. Stamps wear off and were left off many older and handmade pieces. Keep unstamped pieces apart and ask a jeweler or gold buyer to test them while you watch.",
    },
    {
      question: "Do buyers pay for diamonds and stones?",
      answer:
        "Many gold buyers don't, or pay very little. If a stone looks good, ask a jeweler about it first, or have it taken out so you can keep it. At the least, ask the buyer whether the offer includes it.",
    },
    {
      question: "Should I polish it first?",
      answer:
        "No. A buyer pays for metal, and polishing takes a tiny amount away. On an old or signed piece it can also lower the value.",
    },
    {
      question: "Do I need the box or the receipt?",
      answer:
        "Not for plain gold. For a signed piece or a watch, yes. Boxes, papers and receipts help show it's real and can raise what someone will pay.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Selling gold jewelry"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          Read the stamp, weigh each karat on its own, and work out the gold content. Set aside anything worth more whole. Then
          get at least two written offers on the same day and take the larger share after fees. You can do the first four steps
          at your kitchen table before you talk to anyone.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.bbb, SOURCES.ftcGold, SOURCES.nist]}
      related={[
        { href: "/sell-jewelry", label: "Which jewelry to sell as gold" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/worth/14k-gold-chain", label: "What a 14K chain is worth" },
        { href: "/guide/how-to-sell-scrap-gold", label: "Selling scrap gold" },
      ]}
    >
      <Section title="1. Read the stamp">
        <P>
          Look inside ring bands, on clasps and on earring posts. 10K or 417, 14K or 585, and 18K or 750 mean karat gold. GP,
          GF, HGE and RGP mean a gold layer over another metal, and those pieces aren&apos;t worth much by weight. The full
          list is in <A href="/learn/gold-stamps">what gold stamps mean</A>.
        </P>
      </Section>

      <Section title="2. Weigh each karat on its own">
        <P>
          Use a digital scale set to grams. Make one pile per karat, and weigh each pile. Take off leather, cord, and stones you
          can remove without damage. If a stone stays in, write that down, because its weight isn&apos;t gold.
        </P>
      </Section>

      <Section title="3. Work out the gold content">
        <P>
          Grams times the karat over 24, divided by {GRAMS_PER_TROY_OZ}, times the price of a troy ounce. Or let the{" "}
          <A href="/gold-calculator">calculator</A> do it.
        </P>
        {price && (
          <Worked
            title={`A ${G} gram 14K ring`}
            lines={[
              [`${G} g × 14/24`, `${((G * 14) / 24).toFixed(2)} g of pure gold`],
              [`÷ ${GRAMS_PER_TROY_OZ}`, `${((G * 14) / 24 / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(price.melt(G, 14))} of gold`],
            ]}
            note={`${price.line} Before fees, not an offer.`}
          />
        )}
      </Section>

      <Section title="4. Pull out what's worth more whole">
        <Bullets
          items={[
            <>
              <B>A maker&apos;s name you recognize.</B> Search for the name and the piece, and look at what similar ones sold
              for.
            </>,
            <>
              <B>Real stones.</B> A jeweler can tell you in a few minutes whether they matter.
            </>,
            <>
              <B>Age and handwork.</B> The Better Business Bureau notes that a unique or antique piece may bring more sold as
              it is than sold to a buyer who pays by gold weight.
            </>,
            <>
              <B>Something you could wear or give.</B> You can&apos;t buy it back once it&apos;s melted.
            </>,
          ]}
        />
      </Section>

      <Section title="5. Get two offers the same day">
        <P>
          Ask each buyer to weigh and test in front of you, and to write down the weight, karat and price of each piece. Divide
          each offer by the gold content from step 3. That share is the only fair way to compare a price per gram with a price
          for the lot. <A href="/calculators/pawn-comparison">The offer calculator</A> does it for you.
        </P>
      </Section>

      <Section title="6. Finish on paper">
        <P>
          Before you hand anything over, know the total, what was taken off, how you&apos;ll be paid and when. Keep the
          itemized receipt with your photos. You may need it for tax, and it settles any question later. If you&apos;re mailing
          jewelry, <A href="/learn/comparing-gold-offers">settle the return terms first</A>.
        </P>
      </Section>
    </PageFrame>
  );
}
