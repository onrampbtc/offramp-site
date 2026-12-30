import { A, PageFrame } from "@/components/Article";
import { longDate, pageMeta, routeFor } from "@/lib/routes";

const PATH = "/blog";
const TITLE = "Guides to selling gold";
const DESCRIPTION =
  "Plain guides to selling gold jewelry, coins, scrap and inherited pieces: where to go, what to ask and how to check the price you're offered.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const POSTS = [
  {
    path: "/blog/best-place-to-sell-gold",
    title: "Where is the best place to sell gold?",
    body: "Jewelers, coin dealers, pawn shops, mail-in buyers, refiners and auctions, and which one suits the piece you have.",
  },
  {
    path: "/blog/how-to-sell-gold-coins-online",
    title: "How to sell gold coins online",
    body: "Identify the coin, choose where to sell it, and protect yourself when it leaves your hands.",
  },
  {
    path: "/guide/how-to-sell-gold-jewelry",
    title: "How to sell gold jewelry, step by step",
    body: "Six steps, four of which you can do at the kitchen table.",
  },
  {
    path: "/guide/how-to-sell-scrap-gold",
    title: "How to sell scrap gold",
    body: "Why ten minutes of sorting is worth more than any haggling.",
  },
  {
    path: "/guide/sell-inherited-gold",
    title: "How do you sell inherited gold jewelry?",
    body: "What to do first, who decides, and how tax basis works.",
  },
  {
    path: "/guide/pawn-shop-gold-prices",
    title: "How much do pawn shops pay for gold?",
    body: "How to work out the share you're being offered, and what to say at the counter.",
  },
];

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Blog"
      eyebrow="Blog"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer="Start with the piece you have. Each guide gives you the short answer first, then the steps, the math and the questions to ask. None of them depends on selling to us."
      related={[
        { href: "/learn", label: "Everything in Learn" },
        { href: "/calculators", label: "Calculators" },
        { href: "/gold-price", label: "Gold price today" },
      ]}
    >
      <ul className="mt-12 space-y-4">
        {POSTS.map((p) => (
          <li key={p.path} className="rounded-xl border border-line bg-raise p-6">
            <h2 className="font-display text-xl font-semibold text-ink">
              <A href={p.path}>{p.title}</A>
            </h2>
            <p className="mt-2 font-body text-base leading-relaxed text-ink-2">{p.body}</p>
            <p className="mt-3 font-body text-sm text-ink-3">Updated {longDate(routeFor(p.path).updated)}</p>
          </li>
        ))}
      </ul>
    </PageFrame>
  );
}
