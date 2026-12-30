import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { OrganizationJsonLd, WebSiteJsonLd, ServiceJsonLd } from "@/components/JsonLd";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { Analytics } from "@vercel/analytics/next";
import { PriceSeedProvider } from "@/components/PriceSeedProvider";
import { getPriceSeed } from "@/lib/price-seed";
import { ContactRail } from "@/components/ContactRail";
import { PanelLauncher } from "@/components/PanelLauncher";
import { HubSpotTracking } from "@/components/HubSpotTracking";
import { PostHogTracking } from "@/components/PostHogTracking";

// Fonts are bundled with the site, not fetched from Google at build time:
// three production builds failed on that download on Dec 29 2026.
// Estate type: a serif for headlines (Iowan Old Style where the device has it,
// the bundled Newsreader elsewhere, so it is not preloaded), Inter for text and
// numerals, Aileron for the wordmark.
const newsreader = localFont({
  src: [
    { path: "../fonts/Newsreader-latin.woff2", weight: "300 600", style: "normal" },
    { path: "../fonts/Newsreader-latin-italic.woff2", weight: "300 600", style: "italic" },
  ],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});

const aileron = localFont({
  src: [
    { path: "../../public/fonts/Aileron_Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-aileron",
  display: "swap",
});

const inter = localFont({
  src: "../fonts/Inter-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://offrampgold.com"),
  title: {
    default: "What’s Your Gold Worth? | Offramp",
    template: "%s | Offramp",
  },
  description:
    "Work out what the gold in a piece is worth from its karat stamp and weight, keep a record of what you own, and talk with a real person in Austin, Texas.",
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
        className={`${aileron.variable} ${inter.variable} ${newsreader.variable} font-body antialiased bg-paper text-ink`}
      >
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        <ServiceJsonLd />
        <PriceSeedProvider seed={seed}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-3">
            Skip to the page
          </a>
          <Navigation />
          <main id="main" className="min-h-screen">{children}</main>
          <Footer />
        </PriceSeedProvider>
        <ContactRail />
        <PanelLauncher />
        <HubSpotTracking />
        <PostHogTracking />
        <Analytics />
        </body>
    </html>
  );
}
