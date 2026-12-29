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
  // Migration map per docs/BUILD-SPEC.md §3: thin bitcoin-keyword pages 301
  // into /gold-to-bitcoin ("sell gold for bitcoin" = 20 searches/mo; BTC is a
  // differentiator, not an acquisition channel). /blog/* 301s land in M3 when
  // their /guides/ and /learn/ targets exist.
  async redirects() {
    return [
      { source: "/sell-gold-for-bitcoin", destination: "/gold-to-bitcoin", permanent: true },
      { source: "/sell-jewelry-for-bitcoin", destination: "/gold-to-bitcoin", permanent: true },
      { source: "/sell-silver-for-bitcoin", destination: "/gold-to-bitcoin", permanent: true },
      { source: "/sell-gold-coins-for-bitcoin", destination: "/gold-to-bitcoin", permanent: true },
      { source: "/convert-gold-to-bitcoin", destination: "/gold-to-bitcoin", permanent: true },
      { source: "/mail-in-gold-for-bitcoin", destination: "/gold-to-bitcoin", permanent: true },
      // Pages that competed with each other for the same search (Dec 28 2026).
      // Each pair now resolves to the one Google already ranks higher.
      { source: "/guide/when-to-sell-gold", destination: "/learn/is-now-a-good-time-to-sell-gold", permanent: true },
      { source: "/guide/best-place-sell-gold", destination: "/blog/best-place-to-sell-gold", permanent: true },
      { source: "/guide/where-to-sell-gold", destination: "/blog/best-place-to-sell-gold", permanent: true },
      { source: "/guide/gold-vs-bitcoin-investment", destination: "/blog/gold-vs-bitcoin-investment-comparison", permanent: true },
      { source: "/precious-metals-to-crypto", destination: "/gold-to-bitcoin", permanent: true },
    ];
  },
};

export default nextConfig;
