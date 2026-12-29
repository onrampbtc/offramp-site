import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
import { AssayLine } from "@/components/AssayLine";
import { Footer } from "@/components/Footer";
import { OrganizationJsonLd, WebSiteJsonLd, ServiceJsonLd } from "@/components/JsonLd";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { Analytics } from "@vercel/analytics/next";
import { PriceSeedProvider } from "@/components/PriceSeedProvider";
import { getPriceSeed } from "@/lib/price-seed";
import { PanelLauncher } from "@/components/PanelLauncher";
import { HubSpotTracking } from "@/components/HubSpotTracking";
import { PostHogTracking } from "@/components/PostHogTracking";

// Fonts are bundled with the site (src/fonts), not fetched from Google at
// build time: three production builds failed on that download on Dec 29 2026.
const cormorant = localFont({
  src: "../fonts/SourceSerif4-latin.woff2",
  variable: "--font-cormorant",
  weight: "200 900",
  display: "swap",
});

const sora = localFont({
  src: "../fonts/Geist.woff2",
  variable: "--font-sora",
  weight: "100 900",
  display: "swap",
});

const dmMono = localFont({
  src: "../fonts/GeistMono.woff2",
  variable: "--font-dm-mono",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://offrampgold.com"),
  title: {
    default: "Offramp | Sell Gold for Cash or Bitcoin",
    template: "%s | Offramp",
  },
  description:
    "Sell your gold for cash or Bitcoin. Free insured shipping, every piece assayed on camera, wire payment to your bank. The bridge between physical gold and the digital economy.",
  keywords: [
    "sell gold online",
    "sell gold for cash",
    "sell gold for bitcoin",
    "gold to bitcoin",
    "cash for gold",
    "gold calculator",
    "gold price today",
    "sell gold jewelry",
    "sell gold coins",
    "gold buyer online",
  ],
  authors: [{ name: "Offramp" }],
  creator: "Offramp",
  // og:title/og:description/og:image and the twitter equivalents are filled
  // per-page by Next: title/description inherit from each page's metadata,
  // images come from the route-level opengraph-image files (branded, dynamic).
  // Do NOT add title/description/images here — a static value would shadow
  // the per-page inheritance on every page that doesn't export openGraph.
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Offramp",
  },
  twitter: {
    card: "summary_large_image",
  },
  verification: {
    google: "kE79H4vFl-MtuLVjy_QxEXdEgb0YWarxhZvouY0GLbo",
  },
  other: {
    "msvalidate.01": "PENDING_BING_VERIFICATION_CODE",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const seed = await getPriceSeed();
  return (
    <html lang="en">
      <head>
        <GoogleAnalytics />
      </head>
      <body
        className={`${cormorant.variable} ${sora.variable} ${dmMono.variable} font-body antialiased bg-paper text-ink`}
      >
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        <ServiceJsonLd />
        <PriceSeedProvider seed={seed}>
          <AssayLine />
          <Navigation />
          <main className="min-h-screen">{children}</main>
          <Footer />
        </PriceSeedProvider>
        <PanelLauncher />
        <HubSpotTracking />
        <PostHogTracking />
        <Analytics />
        </body>
    </html>
  );
}
