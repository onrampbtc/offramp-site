import type { Metadata } from "next";

/*
  Every page we ask search engines to index, with the date it first shipped
  and the date its words last changed. One list feeds the sitemap, the
  IndexNow ping, the byline dates and the Article structured data, so they
  can't disagree.

  published: first commit of the page in git.
  updated:   change it only when you change what the page says. A new price
             in a table is not an update.
*/

export const SITE = "https://offrampgold.com";

export interface Route {
  path: string;
  published: string;
  updated: string;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}

const r = (
  path: string,
  published: string,
  updated: string,
  changeFrequency: Route["changeFrequency"],
  priority: number
): Route => ({ path, published, updated, changeFrequency, priority });

export const ROUTES: Route[] = [
  r("/", "2026-03-08", "2026-12-29", "daily", 1.0),

  // What it's worth
  r("/ask", "2026-07-11", "2026-12-29", "weekly", 0.9),
  r("/gold-calculator", "2026-03-08", "2026-12-30", "daily", 0.9),
  r("/gold-price", "2026-03-08", "2026-12-30", "daily", 0.9),
  r("/prices/14k-gold-price-per-gram", "2026-07-09", "2026-12-30", "daily", 0.9),
  r("/prices/10k-gold-price-per-gram", "2026-12-28", "2026-12-30", "daily", 0.9),
  r("/prices/18k-gold-price-per-gram", "2026-12-28", "2026-12-30", "daily", 0.9),
  r("/calculators", "2026-07-09", "2026-12-30", "weekly", 0.8),
  r("/calculators/14k", "2026-03-08", "2026-12-30", "daily", 0.8),
  r("/calculators/10k", "2026-03-08", "2026-12-30", "daily", 0.7),
  r("/calculators/18k", "2026-03-08", "2026-12-30", "daily", 0.7),
  r("/calculators/scrap", "2026-03-08", "2026-12-30", "daily", 0.9),
  r("/calculators/dental", "2026-03-08", "2026-12-30", "daily", 0.8),
  r("/calculators/pawn-comparison", "2026-03-08", "2026-12-30", "daily", 0.8),
  r("/calculators/silver", "2026-12-28", "2026-12-30", "daily", 0.8),
  r("/calculators/junk-silver", "2026-12-28", "2026-12-30", "daily", 0.8),
  r("/worth/14k-gold-chain", "2026-12-30", "2026-12-30", "daily", 0.8),
  r("/worth/class-ring", "2026-12-30", "2026-12-30", "daily", 0.8),
  r("/worth/gold-coins", "2026-12-30", "2026-12-30", "daily", 0.8),
  r("/worth/18k-bracelet-or-watch", "2026-12-30", "2026-12-30", "daily", 0.8),

  // Selling
  r("/sell", "2026-03-08", "2026-12-30", "weekly", 0.9),
  r("/how-it-works", "2026-03-08", "2026-12-30", "monthly", 0.8),
  r("/sell-jewelry", "2026-03-08", "2026-12-30", "weekly", 0.9),
  r("/sell-coins", "2026-03-08", "2026-12-30", "weekly", 0.9),
  r("/sell-dental-gold", "2026-03-08", "2026-12-30", "weekly", 0.8),
  r("/austin", "2026-07-09", "2026-12-30", "monthly", 0.8),
  r("/appraise", "2026-12-20", "2026-12-30", "monthly", 0.8),
  r("/consult", "2026-07-09", "2026-12-30", "monthly", 0.8),
  r("/get-kit", "2026-03-08", "2026-12-30", "monthly", 0.5),

  // Learn
  r("/learn", "2026-07-11", "2026-12-30", "weekly", 0.9),
  r("/learn/how-gold-is-priced", "2026-12-30", "2026-12-30", "monthly", 0.8),
  r("/learn/gold-stamps", "2026-12-30", "2026-12-30", "monthly", 0.8),
  r("/learn/comparing-gold-offers", "2026-12-30", "2026-12-30", "monthly", 0.8),
  r("/learn/is-now-a-good-time-to-sell-gold", "2026-12-20", "2026-12-30", "daily", 0.8),
  r("/learn/texas-gold-legal-tender", "2026-12-20", "2026-12-30", "monthly", 0.7),
  r("/guide/how-to-sell-gold-jewelry", "2026-03-08", "2026-12-30", "monthly", 0.7),
  r("/guide/how-to-sell-scrap-gold", "2026-03-08", "2026-12-30", "monthly", 0.7),
  r("/guide/sell-inherited-gold", "2026-03-08", "2026-12-30", "monthly", 0.7),
  r("/guide/pawn-shop-gold-prices", "2026-03-08", "2026-12-30", "monthly", 0.7),
  r("/blog", "2026-03-14", "2026-12-30", "monthly", 0.5),
  r("/blog/best-place-to-sell-gold", "2026-05-03", "2026-12-30", "monthly", 0.8),
  r("/blog/how-to-sell-gold-coins-online", "2026-03-16", "2026-12-30", "monthly", 0.7),

  // Offramp
  r("/about", "2026-03-14", "2026-12-30", "monthly", 0.5),
  r("/contact", "2026-03-14", "2026-12-30", "monthly", 0.5),
  r("/faq", "2026-03-14", "2026-12-30", "monthly", 0.6),
  r("/reviews", "2026-03-14", "2026-12-30", "monthly", 0.3),
  r("/ledger", "2026-07-11", "2026-12-29", "monthly", 0.7),
  r("/family-vault", "2026-07-09", "2026-12-29", "monthly", 0.7),
  r("/widget", "2026-06-01", "2026-12-30", "monthly", 0.5),
  r("/privacy", "2026-03-14", "2026-12-30", "monthly", 0.2),
  r("/terms", "2026-03-14", "2026-12-30", "monthly", 0.2),
];

export function routeFor(path: string): Route {
  const found = ROUTES.find((x) => x.path === path);
  if (!found) throw new Error(`${path} is missing from src/lib/routes.ts`);
  return found;
}

/** "2026-12-30" to "December 29, 2026", with no time zone surprises. */
export function longDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Page metadata: one title and one description everywhere they appear.
 * The root layout adds "| Offramp" to the browser title.
 */
export function pageMeta(path: string, title: string, description: string, card?: string): Metadata {
  const url = `${SITE}${path}`;
  const image = {
    url: `/api/og?t=${encodeURIComponent(card ?? title)}`,
    width: 1200,
    height: 630,
    alt: card ?? title,
  };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Offramp", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
