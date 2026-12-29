import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Customer Reviews",
  description:
    "Offramp is a new gold buyer in Austin, Texas. It has no customer reviews yet, so this page does not show any. See who you are dealing with and how to reach a person.",
  keywords: [
    "offramp reviews",
    "gold buyer reviews",
    "sell gold reviews",
  ],
  openGraph: {
    title: "Customer Reviews | Offramp",
    description:
      "Offramp is new and has no customer reviews yet, so this page does not show any.",
    type: "website",
    locale: "en_US",
    siteName: "Offramp",
    url: "https://offrampgold.com/reviews",
    images: [{ url: "/api/og?t=Customer%20Reviews", width: 1200, height: 630, alt: "Customer Reviews | Offramp" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Customer Reviews | Offramp",
    description: "Offramp is new and has no customer reviews yet, so this page does not show any.",
  },
  alternates: { canonical: "https://offrampgold.com/reviews" },
};

export default function ReviewsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "Reviews", url: "https://offrampgold.com/reviews" },
        ]}
      />
      {children}
    </>
  );
}
