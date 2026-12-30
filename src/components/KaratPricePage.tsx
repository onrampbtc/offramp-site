import { A, P, PageFrame, Section, Table, type Faq } from "@/components/Article";
import { SellNext } from "@/components/SellNext";
import { GRAMS_PER_DWT, GRAMS_PER_TROY_OZ, getPriceBasis, usd } from "@/lib/melt";
import { pageMeta } from "@/lib/routes";
import { SOURCES } from "@/lib/sources";
import { selectRows, isSupabaseConfigured } from "@/lib/supabase";

/*
  Shared "Nk gold price per gram" page (price-table template, spec §9.2).
  US searches/mo and Semrush difficulty, 28 Dec 2026: 14k 74,000/30,
  10k 40,500/29, 18k 22,200/20. The matching /calculators/Nk pages target
  "Nk gold calculator" instead, so the two no longer compete.
  Server-rendered; the route files set revalidate = 3600.
*/

export interface KaratConfig {
  k: "10k" | "14k" | "18k";
  karat: 10 | 14 | 18;
  percent: string;
  stamps: string;
  itemsNote: string;
}

export const KARAT_PAGES: Record<KaratConfig["k"], KaratConfig> = {
  "10k": {
    k: "10k",
    karat: 10,
    percent: "41.67%",
    stamps: "10K, 417 or 416",
    itemsNote:
      "Class rings, older American chains and many men's rings are 10K. It's less than half gold, so it wears well and is worth less a gram.",
  },
  "14k": {
    k: "14k",
    karat: 14,
    percent: "58.33%",
    stamps: "14K, 585 or 583",
    itemsNote:
      "14K is the most common purity in American jewelry: wedding bands, chains, earrings and most engagement settings.",
  },
  "18k": {
    k: "18k",
    karat: 18,
    percent: "75%",
    stamps: "18K or 750",
    itemsNote:
      "18K is common in European and fine jewelry. The color is a little richer than 14K and the metal is softer, so older pieces are often worn thin.",
  },
};

const WEIGHTS = [1, 2, 3, 5, 7, 10, 20, 50];

interface SpotRow {
  ts: string;
  gold_usd_oz: number;
}

async function getHistory(): Promise<SpotRow[]> {
  if (!isSupabaseConfigured()) return [];
  const res = await selectRows("spot_prices", "select=ts,gold_usd_oz&order=ts.desc&limit=30");
  return res.ok && res.data ? (res.data as unknown as SpotRow[]).slice().reverse() : [];
}

const day = (ts: string) =>
  new Date(ts).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Chicago" });

function Sparkline({ history }: { history: SpotRow[] }) {
  const vals = history.map((r) => Number(r.gold_usd_oz));
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const w = 320;
  const h = 64;
  const pts = vals
    .map((v, i) => `${(i / (vals.length - 1)) * w},${h - ((v - min) / span) * (h - 8) - 4}`)
    .join(" ");
  return (
    <figure className="mt-6 rounded-xl border border-line bg-raise p-5 text-ink">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-16 w-full"
        role="img"
        aria-label={`Gold price per troy ounce from ${day(history[0].ts)} to ${day(history[history.length - 1].ts)}, between ${usd(min)} and ${usd(max)}.`}
      >
        <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <figcaption className="mt-3 font-body text-sm text-ink-3">
        Gold per troy ounce in our last {history.length} daily readings, {day(history[0].ts)} to{" "}
        {day(history[history.length - 1].ts)}. Low {usd(min)}, high {usd(max)}.
      </figcaption>
    </figure>
  );
}

export function karatPriceMeta(k: KaratConfig["k"]) {
  const K = k.toUpperCase();
  return pageMeta(
    `/prices/${k}-gold-price-per-gram`,
    `${K} Gold Price Per Gram Today`,
    `What a gram of ${K} gold is worth today, by the gram, pennyweight and troy ounce, plus a table by weight. Gold content with the price and date used.`
  );
}

export async function KaratPricePage({ config }: { config: KaratConfig }) {
  const { k, karat, percent, stamps, itemsNote } = config;
  const K = k.toUpperCase();
  const [price, history] = await Promise.all([getPriceBasis(), getHistory()]);

  const faqs: Faq[] = [
    ...(price
      ? [
          {
            question: `How much is ${K} gold worth per gram today?`,
            answer: `${usd(price.melt(1, karat))} on ${price.date}, using a gold price of ${usd(price.spot)} per troy ounce. That's the gold in it. A buyer pays less, because testing, refining and their margin come out of it.`,
          },
        ]
      : []),
    {
      question: `How is the ${K} price per gram worked out?`,
      answer: `${K} gold is ${karat}/24, or ${percent}, gold. Divide the gold price per troy ounce by 31.1035 to get the price of a gram of pure gold, then multiply by ${karat}/24.`,
    },
    {
      question: `What stamp does ${K} gold carry?`,
      answer: `Look for ${stamps}, usually inside a ring band or on a clasp. A stamp is a claim, not proof, and plated pieces add letters such as GP, GF, HGE or RGP.`,
    },
    {
      question: `How do I compare ${K} offers from two buyers?`,
      answer:
        "Turn both into dollars per gram, after fees. If one quotes by the pennyweight, divide by 1.555. Then divide each by the gold content per gram on this page. The higher share is the better offer.",
    },
  ];

  return (
    <>
      <PageFrame
        path={`/prices/${k}-gold-price-per-gram`}
        crumb={`${K} per gram`}
        parent={{ name: "Gold price", path: "/gold-price" }}
        title={`${K} gold price per gram today`}
        description={`Value of the gold in ${K} pieces by weight.`}
        article={false}
        next={false}
        answer={
          price ? (
            <>
              A gram of {K} gold holds {usd(price.melt(1, karat))} of gold, using a price of {usd(price.spot)} per troy
              ounce on {price.date}. {K} is {percent} gold. That&apos;s the full value of the metal. It isn&apos;t an offer,
              and a buyer will pay less.
            </>
          ) : (
            <>
              {K} gold is {percent} gold. The price isn&apos;t loading right now, so we won&apos;t show a number. Try again
              in a few minutes.
            </>
          )
        }
        faqs={faqs}
        faqTitle={`${K} price questions`}
        sources={[SOURCES.nist, SOURCES.ftcGold]}
        related={[
          { href: "/gold-price", label: "All gold prices" },
          { href: `/calculators/${k}`, label: `${K} calculator` },
          ...(["10k", "14k", "18k"] as const)
            .filter((o) => o !== k)
            .map((o) => ({ href: `/prices/${o}-gold-price-per-gram`, label: `${o.toUpperCase()} price per gram` })),
          { href: "/calculators/scrap", label: "Scrap gold calculator" },
          { href: "/calculators/pawn-comparison", label: "Check an offer" },
        ]}
      >
        {price && (
          <>
            <Table
              head={[`Unit of ${K} gold`, "Gold content"]}
              rows={[
                ["Per gram", usd(price.melt(1, karat))],
                ["Per pennyweight (dwt)", usd(price.melt(GRAMS_PER_DWT, karat))],
                ["Per troy ounce", usd(price.melt(GRAMS_PER_TROY_OZ, karat))],
              ]}
              caption={price.line}
            />
            <Section title={`${K} gold value by weight`}>
              <P>{itemsNote}</P>
              <Table
                head={["Weight", "Gold content"]}
                rows={WEIGHTS.map((g) => [`${g} ${g === 1 ? "gram" : "grams"} of ${K}`, usd(price.melt(g, karat))])}
                caption={`${price.line} Before fees, not an offer.`}
              />
            </Section>
          </>
        )}
        {history.length >= 2 && <Sparkline history={history} />}
        <Section title="Why a buyer pays less than this">
          <P>
            The table shows all the gold in the metal. Before a buyer can turn a chain back into gold, they have to test it,
            have it refined and carry the risk that the price moves. That and their profit come out of the number. Shares
            differ from one buyer to the next, so <A href="/learn/comparing-gold-offers">compare at least two offers</A>.
          </P>
          <P>
            Got one already? <A href="/calculators/pawn-comparison">Check it against the gold</A>.
          </P>
        </Section>
      </PageFrame>
      <SellNext source={`${k}-price`} />
      <div className="h-16" />
    </>
  );
}
