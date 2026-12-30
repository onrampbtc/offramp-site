import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/learn/gold-stamps";
const TITLE = "What do the stamps on gold jewelry mean?";
const DESCRIPTION =
  "What 10K, 14K, 417, 585, 750, 916, GP, GF, HGE, RGP, 925 and vermeil mean on jewelry, which ones are solid karat gold, and why a stamp isn't proof.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const SOLID = [
  { marks: "10K, 10KT, 417, 416", karat: 10 },
  { marks: "14K, 14KT, 585, 583", karat: 14 },
  { marks: "18K, 18KT, 750", karat: 18 },
  { marks: "22K, 916", karat: 22 },
  { marks: "24K, 999", karat: 24 },
];

const LAYER = [
  ["GP", "Gold plated", "A thin layer of gold over another metal"],
  ["GEP, HGE", "Gold electroplate, heavy gold electroplate", "Gold put on with an electric current"],
  ["RGP, or a fraction such as 1/40 12K RGP", "Rolled gold plate", "A bonded layer. The fraction is its share of the metal's weight"],
  ["GF, or 1/20 14K GF", "Gold filled", "A bonded layer that's at least 1/20 of the metal's weight"],
  ["925, STERLING", "Sterling silver", "Silver, even if it looks gold"],
  ["VERMEIL", "Gold over sterling silver", "Silver underneath, with at least 2.5 microns of 10K or better on top"],
];

export default async function Page() {
  const price = await getPriceBasis();
  const faqs: Faq[] = [
    {
      question: "Is 585 real gold?",
      answer:
        "Yes. 585 means 585 parts gold in 1,000, which is the European way to write 14K. In the same way, 417 is 10K, 750 is 18K and 916 is 22K.",
    },
    {
      question: "Does all real gold have a stamp?",
      answer:
        "No. Stamps wear off, get lost when a ring is resized, and were left off a lot of older and handmade pieces. The federal rules cover how a mark may be used when there is one. No stamp means unknown, not fake.",
    },
    {
      question: "Can a stamp be fake?",
      answer:
        "Yes. Anyone with a punch can mark a piece 14K. That's why a buyer tests the metal and pays on the test, and why you should ask to see the result.",
    },
    {
      question: "What does KP mean after the karat?",
      answer:
        "Karat plumb. 14KP means the gold is a full 14K, with no rounding down. It doesn't mean plated. Plated pieces say GP.",
    },
    {
      question: "Is gold-filled jewelry worth anything as scrap?",
      answer: `Some, but far less than karat gold of the same weight. In a piece marked 1/20 14K GF, the gold layer is about 5% of the weight, and only 14/24 of that layer is gold. So under 3% of the weight is pure gold, and it costs more to recover.`,
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Gold stamps"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          A number with K, or a three-digit number such as 417, 585 or 750, is the share of the metal that&apos;s gold: 10K,
          14K and 18K. Letters such as GP, GF, HGE or RGP mean a layer of gold over another metal. A stamp is the
          maker&apos;s claim, so only a test proves it.
        </>
      }
      faqs={faqs}
      sources={[
        SOURCES.ftcGold,
        SOURCES.ftcVermeil,
        SOURCES.ftcMarks,
        SOURCES.stampTolerance,
        SOURCES.stampMaker,
      ]}
      related={[
        { href: "/gold-calculator", label: "Gold calculator" },
        { href: "/learn/how-gold-is-priced", label: "How gold is priced" },
        { href: "/worth/14k-gold-chain", label: "What a 14K chain is worth" },
        { href: "/ask", label: "Photograph a stamp" },
      ]}
    >
      <Section title="Marks that mean solid karat gold">
        <P>
          Pure gold is 24 karat. The karat number is parts out of 24, and the three-digit number is parts out of 1,000. They
          say the same thing two ways.
        </P>
        <Table
          head={["Mark", "Gold in it", ...(price ? ["Gold content of 1 gram"] : [])]}
          rows={SOLID.map((s) => [
            s.marks,
            s.karat === 24 ? "99.9%" : `${((s.karat / 24) * 100).toFixed(1)}%`,
            ...(price ? [usd(price.melt(1, s.karat))] : []),
          ])}
          caption={price ? `${price.line} Before fees, not an offer.` : undefined}
        />
        <P>
          &ldquo;Solid&rdquo; here means the metal is that karat all the way through. The piece can still be hollow. Under the
          FTC&apos;s Jewelry Guides, a hollow piece shouldn&apos;t be called solid gold.
        </P>
      </Section>

      <Section title="Marks that mean a layer of gold">
        <P>
          The karat number on these describes the layer, not the piece. This is the mistake we&apos;d most like to save you
          from: a chain marked 14K GF isn&apos;t a 14K chain.
        </P>
        <Table text head={["Mark", "Name", "What it is"]} rows={LAYER} />
      </Section>

      <Section title="Where to look">
        <Bullets
          items={[
            <>
              <B>Rings:</B> inside the band, often near the bottom. Resizing can cut through the mark.
            </>,
            <>
              <B>Chains and bracelets:</B> on the clasp or the small tag beside it. A clasp may have been replaced, so check
              both ends.
            </>,
            <>
              <B>Earrings:</B> on the post or the back. Loose backs are often a different metal.
            </>,
            <>
              <B>Watches:</B> inside the case back and on the bracelet clasp. They can differ.
            </>,
            <>
              <B>Dental gold:</B> no stamp. <A href="/calculators/dental">Use the dental calculator</A>.
            </>,
          ]}
        />
        <P>
          Your phone is a good magnifier. Wipe the spot, use side light instead of flash, and take the photo from a hand&apos;s
          width away. You can also <A href="/ask">let our photo reader read the stamp</A>. It reads the mark only, and it
          never sets a price.
        </P>
      </Section>

      <Section title="How exact does a stamp have to be?">
        <P>
          In the United States a gold stamp can&apos;t overstate the metal by much. Federal law allows the metal itself to
          fall short by 3 parts in 1,000. For most jewelry, 7 parts in 1,000 is allowed when solder is counted. The law also
          says a karat mark has to come with the maker&apos;s name or registered trademark.
        </P>
        <P>
          So a second small mark beside the karat is a good sign. A karat mark all alone isn&apos;t proof of a problem,
          especially on foreign or old pieces, but it&apos;s a reason to have the piece tested.
        </P>
      </Section>

      <Section title="If there's no stamp">
        <Bullets
          items={[
            <>Try a magnet. Gold isn&apos;t magnetic. If the piece jumps to the magnet, the core is something else.</>,
            <>Don&apos;t stop there. Copper, brass and silver aren&apos;t magnetic either, so passing proves little.</>,
            <>Look at worn edges. A different color underneath means a layer.</>,
            <>Keep it in its own bag and ask a jeweler or a gold buyer to test it while you watch.</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
