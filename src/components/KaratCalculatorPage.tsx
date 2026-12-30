import { A, Bullets, P, PageFrame, Section, Table, Worked, type Faq } from "@/components/Article";
import { GoldCalc, KARAT_OPTIONS } from "@/components/GoldCalc";
import { WebApplicationJsonLd } from "@/components/JsonLd";
import { GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { SITE, pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";

/*
  /calculators/10k, /14k and /18k. They answer "Nk gold calculator"; the
  price-per-gram tables live at /prices/Nk-gold-price-per-gram.
*/

interface Config {
  karat: 10 | 14 | 18;
  index: number;
  share: string;
  stamps: string;
  grams: number;
  piece: string;
  about: string;
  mistake: string;
}

export const KARAT_CALCS: Record<"10k" | "14k" | "18k", Config> = {
  "10k": {
    karat: 10,
    index: 0,
    share: "41.7%",
    stamps: "10K, 417 or 416",
    grams: 15,
    piece: "a 15 gram men's class ring, stone removed",
    about:
      "10K is less than half gold. The rest is silver, copper, zinc or nickel, added for color and strength. It's common in class rings, men's rings and lighter chains.",
    mistake:
      "Class rings are the usual surprise. They feel heavy, but the stone can be several grams and it isn't gold. Weigh the ring, then take off a fair guess for the stone.",
  },
  "14k": {
    karat: 14,
    index: 1,
    share: "58.3%",
    stamps: "14K, 585 or 583",
    grams: 22,
    piece: "a 22 gram rope chain",
    about:
      "14K is a little more than half gold. It's the karat you'll see on a lot of American wedding bands, chains, earrings and settings.",
    mistake:
      "Check for letters after the number. 14K GF or 14K GP is a thin layer of 14K gold over another metal, and this calculator doesn't fit it.",
  },
  "18k": {
    karat: 18,
    index: 2,
    share: "75%",
    stamps: "18K or 750",
    grams: 30,
    piece: "a 30 gram link bracelet",
    about:
      "18K is three quarters gold. It's common in European and fine jewelry, and in the cases and bracelets of gold watches.",
    mistake:
      "If the piece carries a maker's name you recognize, find out what it sells for whole before you think about its weight. It can be worth more than its gold.",
  },
};

export function karatCalcMeta(k: keyof typeof KARAT_CALCS) {
  const c = KARAT_CALCS[k];
  return pageMeta(
    `/calculators/${k}`,
    `${c.karat}K Gold Calculator: What Is My ${c.karat}K Gold Worth?`,
    `Enter the weight of your ${c.karat}K gold in grams, pennyweight or troy ounces and see the value of the gold in it, with the price and date used. An estimate before fees, not an offer.`
  );
}

export async function KaratCalculatorPage({ k }: { k: keyof typeof KARAT_CALCS }) {
  const c = KARAT_CALCS[k];
  const path = `/calculators/${k}`;
  const price = await getPriceBasis();
  const perGram = price ? price.melt(1, c.karat) : 0;
  const pure = (c.grams * c.karat) / 24;

  const faqs: Faq[] = [
    {
      question: `How do I work out what ${c.karat}K gold is worth?`,
      answer: `Multiply the weight in grams by ${c.karat}/24 to get the pure gold in it. Divide by 31.1035 to turn grams into troy ounces. Multiply by the gold price per troy ounce.${
        price ? ` At ${usd(price.spot)} an ounce on ${price.date}, that comes to ${usd(perGram)} for each gram of ${c.karat}K.` : ""
      }`,
    },
    {
      question: `Will a buyer pay this much for my ${c.karat}K gold?`,
      answer:
        "No. This is the gold content, and testing, refining and the buyer's margin come out of it. Get more than one written offer and divide each by this number to see what share you're being paid.",
    },
    {
      question: `What does a ${c.karat}K stamp look like?`,
      answer: `Look for ${c.stamps}. On rings it's inside the band. On chains and bracelets it's on or near the clasp. A stamp is the maker's claim, so a buyer will still test the metal.`,
    },
  ];

  return (
    <PageFrame
      path={path}
      crumb={`${c.karat}K calculator`}
      parent={{ name: "Calculators", path: "/calculators" }}
      title={`${c.karat}K gold calculator`}
      description={`Value of the gold in ${c.karat}K jewelry and scrap, by weight.`}
      article={false}
      next={false}
      answer={
        price ? (
          <>
            {c.karat}K gold holds {usd(perGram)} of gold a gram, using a gold price of {usd(price.spot)} a troy ounce on{" "}
            {price.date}. Weigh your piece and enter it below. The result is the gold in it before fees. It isn&apos;t an
            offer, and a buyer will pay less.
          </>
        ) : (
          <>
            {c.karat}K gold is {c.share} gold. Weigh your piece and enter it below to see the value of the gold in it,
            before fees. It isn&apos;t an offer, and a buyer will pay less.
          </>
        )
      }
      faqs={faqs}
      faqTitle={`${c.karat}K questions`}
      sources={[SOURCES.nist, SOURCES.ftcGold]}
      related={[
        { href: `/prices/${k}-gold-price-per-gram`, label: `${c.karat}K gold price per gram` },
        { href: "/gold-calculator", label: "All karats" },
        { href: "/calculators/scrap", label: "Scrap gold calculator" },
        { href: "/learn/gold-stamps", label: "What gold stamps mean" },
      ]}
    >
      <WebApplicationJsonLd
        name={`${c.karat}K gold calculator`}
        description={`Free calculator for the value of the gold in ${c.karat}K pieces, by weight.`}
        url={`${SITE}${path}`}
      />
      <GoldCalc options={KARAT_OPTIONS} start={c.index} startGrams={c.grams} />

      <Section title={`An example: ${c.piece}`}>
        <P>{c.about}</P>
        {price && (
          <Worked
            title={`${c.grams} grams of ${c.karat}K`}
            lines={[
              [`${c.grams} g × ${c.karat}/24`, `${pure.toFixed(2)} g of pure gold`],
              [`${pure.toFixed(2)} g ÷ ${GRAMS_PER_TROY_OZ}`, `${(pure / GRAMS_PER_TROY_OZ).toFixed(4)} troy ounces`],
              [`× ${usd(price.spot)} an ounce`, `${usd(price.melt(c.grams, c.karat))} of gold`],
            ]}
            note={`${price.line} Gold content before fees, not an offer.`}
          />
        )}
      </Section>

      <Section title="Three things to check before you trust the number">
        <Bullets
          items={[
            <>Use a scale that reads grams to at least one decimal place. A kitchen scale is fine for a first look.</>,
            <>{c.mistake}</>,
            <>
              Weigh each karat on its own. Mixing {c.karat}K with another karat gives you a wrong answer for both. The{" "}
              <A href="/calculators/scrap">scrap calculator</A> page shows how to sort a pile.
            </>,
          ]}
        />
      </Section>

      <Section title={`${c.karat}K next to the other karats`}>
        <P>The same weight is worth very different amounts depending on the stamp.</P>
        {price && (
          <Table
            head={["Karat", "Gold in it", "Gold content of 10 g"]}
            rows={[10, 14, 18, 22, 24].map((x) => [
              `${x}K`,
              x === 24 ? "99.9%" : `${((x / 24) * 100).toFixed(1)}%`,
              usd(price.melt(10, x)),
            ])}
            caption={price.line}
          />
        )}
      </Section>
    </PageFrame>
  );
}
