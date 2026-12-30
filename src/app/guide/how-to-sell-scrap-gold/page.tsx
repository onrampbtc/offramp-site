import { A, B, Bullets, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

export const revalidate = 3600;

const PATH = "/guide/how-to-sell-scrap-gold";
const TITLE = "How to sell scrap gold";
const DESCRIPTION =
  "Sort scrap gold by karat, pull out plated pieces, weigh each pile and get the offer per pile. Who buys scrap gold, when a refiner makes sense, and the mistakes that cost the most.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const LOT = [
  { karat: 10, grams: 14 },
  { karat: 14, grams: 25 },
  { karat: 18, grams: 6 },
];

export default async function Page() {
  const price = await getPriceBasis();
  const grams = LOT.reduce((s, l) => s + l.grams, 0);
  const sorted = price ? LOT.reduce((s, l) => s + price.melt(l.grams, l.karat), 0) : 0;
  const mixed = price ? price.melt(grams, 10) : 0;
  const faqs: Faq[] = [
    {
      question: "Who buys scrap gold?",
      answer:
        "Jewelers, pawn shops, coin and bullion dealers, mail-in buyers and refiners. Any of them can be a good or a poor choice on a given day. The share they pay after fees is what separates them.",
    },
    {
      question: "Can I sell directly to a refiner?",
      answer:
        "Sometimes. Many refiners deal mainly with businesses or set a minimum lot and a fee, so it tends to make sense for larger amounts. Ask for the minimum, the fee, how they test, and how long you'll wait.",
    },
    {
      question: "Are gold-plated and gold-filled pieces worth selling?",
      answer:
        "Plated pieces hold almost no gold. Gold-filled pieces hold a little, and a few buyers take them in quantity. Keep both out of your karat gold, or they'll pull the price of the whole lot down.",
    },
    {
      question: "Is it better to sell scrap gold all at once?",
      answer:
        "A bigger lot can earn a better share, because testing and handling cost the buyer about the same each time. But get the price per karat pile, not one price for everything.",
    },
  ];

  return (
    <PageFrame
      path={PATH}
      crumb="Selling scrap gold"
      parent={{ name: "Learn", path: "/learn" }}
      title={TITLE}
      description={DESCRIPTION}
      answer={
        <>
          Sort it by karat, take out anything plated, and weigh each pile in grams. Work out the gold content of each pile, then
          ask at least two buyers for a price per pile, in writing. Scrap is worth its metal and nothing more, so the only
          questions are how much gold you have and what share you&apos;re paid.
        </>
      }
      faqs={faqs}
      sources={[SOURCES.bbb, SOURCES.ftcGold]}
      related={[
        { href: "/calculators/scrap", label: "Scrap gold calculator" },
        { href: "/calculators/dental", label: "Dental gold calculator" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
      ]}
    >
      <Section title="What's scrap, and what only looks like it">
        <P>
          Broken chains, single earrings, bent rings and worn bands are scrap. So is dental gold. A watch, an old coin or a
          signed piece might not be, even if it&apos;s broken. Set those aside and ask someone who sells them whole.
        </P>
        <P>
          The gold in a broken piece is worth exactly what the gold in a perfect one is. Don&apos;t accept a lower price per
          gram because something is bent.
        </P>
      </Section>

      <Section title="Sort before anyone weighs it">
        <P>
          Read each stamp and make a bag for each karat: 10K, 14K, 18K, and one for unmarked. Move GP, GF, HGE and RGP pieces to
          a separate bag. This is ten minutes of work, and it&apos;s the step that pays the most.
        </P>
        {price && (
          <>
            <Table
              head={["Pile", "Weight", "Gold content"]}
              rows={[
                ...LOT.map((l) => [`${l.karat}K`, `${l.grams} g`, usd(price.melt(l.grams, l.karat))]),
                [<B key="t">Sorted total</B>, `${grams} g`, <B key="v">{usd(sorted)}</B>],
                ["Same gold, unsorted and priced as 10K", `${grams} g`, usd(mixed)],
              ]}
              caption={`${price.line} Before fees, not an offer.`}
            />
            <P>In this example, sorting is worth {usd(sorted - mixed)} before any buyer takes a share.</P>
          </>
        )}
      </Section>

      <Section title="Choose who to ask">
        <Bullets
          items={[
            <>
              <B>A local jeweler or coin dealer</B> can test in front of you and usually has a name to protect in town.
            </>,
            <>
              <B>A pawn shop</B> is quick and pays on the spot. It also makes loans, so say clearly that you&apos;re selling.
            </>,
            <>
              <B>A mail-in buyer</B> may pay more or less than either. Your gold is out of your hands while you decide, so the
              return terms matter as much as the price.
            </>,
            <>
              <B>A refiner</B> is worth a call for a large lot.
            </>,
          ]}
        />
        <P>
          <A href="/blog/best-place-to-sell-gold">Best place to sell gold</A> goes through each one in more detail.
        </P>
      </Section>

      <Section title="Mistakes that cost the most">
        <Bullets
          items={[
            <>Taking one price for a mixed bag.</>,
            <>Melting it yourself. You lose the stamps, some of the metal, and the buyer&apos;s confidence.</>,
            <>Forgetting stones. A buyer will take their weight off, so take it off your own number too.</>,
            <>Comparing a price per gram with a price per pennyweight. One pennyweight is about 1.555 grams.</>,
            <>Selling to the first person who asks. The Better Business Bureau&apos;s advice is to get several quotes.</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
