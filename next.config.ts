import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The panel is framed by the launcher on our own three sites and nowhere else.
  async headers() {
    return [
      {
        source: "/panel",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://goldbuyer.io https://www.goldbuyer.io https://goldvsbitcoin.org https://www.goldvsbitcoin.org",
          },
        ],
      },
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
