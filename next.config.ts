import type { NextConfig } from "next";

// Sent with every response. None of these change how a page looks or loads.
const BASE_HEADERS = [
  // A file is what its content type says, never "sniffed" into a script.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites learn the page a visitor came from only as "offrampgold.com".
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Features the site never uses are off, here and in anything it embeds.
  // Camera is left alone: the panel's photo step asks for it.
  { key: "Permissions-Policy", value: "geolocation=(), microphone=(), payment=(), usb=(), browsing-topics=()" },
];
const SISTER_SITES = "https://goldbuyer.io https://www.goldbuyer.io https://goldvsbitcoin.org https://www.goldvsbitcoin.org";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Who may show our pages inside a frame. When two rules match a path and
  // set the same header, the later one wins, so the order below matters.
  async headers() {
    return [
      // Default: nobody but this site. Without it any page on the web can load
      // /admin or /ledger invisibly under its own buttons (clickjacking).
      {
        source: "/:path*",
        headers: [...BASE_HEADERS, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }],
      },
      // The panel is framed by the launcher on our own three sites and nowhere else.
      {
        source: "/panel",
        headers: [{ key: "Content-Security-Policy", value: `frame-ancestors 'self' ${SISTER_SITES}` }],
      },
      // Made to be embedded on other people's sites (the calculator widget).
      { source: "/embed/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
    ];
  },
  // Every redirect goes straight to a live page: no chains.
  // permanent: false (Dec 2026) so a move is easy to undo. Search engines
  // still follow it; switch to true once the new homes are settled.
  async redirects() {
    const to = (destination: string, sources: string[]) =>
      sources.map((source) => ({ source, destination, permanent: false }));
    const SISTER = "https://goldvsbitcoin.org";
    return [
      // Pages about paying in bitcoin: Offramp doesn't do this.
      ...to("/sell", [
        "/gold-to-bitcoin",
        "/blog/best-way-to-convert-gold-to-bitcoin",
        "/sell-gold-for-bitcoin",
        "/sell-jewelry-for-bitcoin",
        "/sell-silver-for-bitcoin",
        "/sell-gold-coins-for-bitcoin",
        "/convert-gold-to-bitcoin",
        "/mail-in-gold-for-bitcoin",
        "/precious-metals-to-crypto",
      ]),
      // Gold against bitcoin, and money history: these live on the sister site.
      ...to(`${SISTER}/compare`, ["/guide/bitcoin-vs-gold"]),
      ...to(`${SISTER}/compare/gold-vs-bitcoin-scarcity`, ["/guide/digital-gold"]),
      ...to(`${SISTER}/compare/store-of-value`, ["/guide/store-of-value", "/blog/is-bitcoin-the-new-gold"]),
      ...to(`${SISTER}/compare/should-i-hold-gold-or-bitcoin`, [
        "/guide/gold-vs-bitcoin-investment",
        "/blog/gold-vs-bitcoin-investment-comparison",
        "/blog/should-i-sell-gold-for-bitcoin",
      ]),
      ...to(`${SISTER}/glossary/hard-money`, ["/guide/hard-money"]),
      ...to(`${SISTER}/glossary/gold-standard`, ["/guide/gold-standard"]),
      ...to(`${SISTER}/glossary/debasement`, ["/guide/money-printing"]),
      ...to(`${SISTER}/gold-101/debasement-explained`, ["/guide/currency-debasement"]),
      // The Gold Ledger has one page now, with the tool on it.
      ...to("/ledger", ["/family-vault"]),
      // One answer, one URL.
      ...to("/calculators/dental", ["/worth/dental-gold"]),
      ...to("/learn/comparing-gold-offers", ["/compare"]),
      // It offered coins and bars for sale, which Offramp doesn't do.
      ...to("/worth/gold-coins", ["/buy-gold"]),
      // The old share image. Links to it still circulate.
      ...to("/opengraph-image", ["/og-image.png", "/og-image.svg"]),
      // Pages that competed with each other for the same search (Dec 28 2026).
      { source: "/guide/when-to-sell-gold", destination: "/learn/is-now-a-good-time-to-sell-gold", permanent: true },
      { source: "/guide/best-place-sell-gold", destination: "/blog/best-place-to-sell-gold", permanent: true },
      { source: "/guide/where-to-sell-gold", destination: "/blog/best-place-to-sell-gold", permanent: true },
    ];
  },
};

export default nextConfig;
