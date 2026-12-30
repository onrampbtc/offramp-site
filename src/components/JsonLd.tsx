import { BUYING_OPEN, EMAIL_ADDRESS, PHONE_E164 } from "@/lib/business";

/*
  Structured data. Only what is true and visible on the site: no offers,
  ratings, payout shares or payment claims. Search engines and assistants
  repeat this text word for word.
*/

const SITE = "https://offrampgold.com";
const ORG_ID = `${SITE}/#organization`;
const ORG = { "@type": "Organization", "@id": ORG_ID, name: "Offramp", url: SITE };

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function OrganizationJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        ...ORG,
        logo: `${SITE}/icon.svg`,
        image: `${SITE}/opengraph-image`,
        description:
          "Offramp is a gold buyer in Austin, Texas. Its calculators and guides show what the gold in jewelry, coins and scrap is worth, and a person answers questions by phone, email or appointment.",
        address: {
          "@type": "PostalAddress",
          streetAddress: "500 W 2nd St Ste 1900",
          addressLocality: "Austin",
          addressRegion: "TX",
          postalCode: "78701",
          addressCountry: "US",
        },
        telephone: PHONE_E164,
        email: EMAIL_ADDRESS,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: PHONE_E164,
          email: EMAIL_ADDRESS,
          areaServed: "US",
          availableLanguage: "English",
        },
      }}
    />
  );
}

export function WebSiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Offramp",
        url: SITE,
        publisher: { "@id": ORG_ID },
      }}
    />
  );
}


/** Offramp is the byline. No invented people. Dates come from src/lib/routes.ts. */
export function ArticleJsonLd({
  headline,
  description,
  url,
  datePublished,
  dateModified,
}: {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  /** ignored: old pages passed an invented person here */
  author?: string;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline,
        description,
        url,
        mainEntityOfPage: url,
        image: `${SITE}/opengraph-image`,
        datePublished,
        dateModified: dateModified ?? datePublished,
        author: ORG,
        publisher: { ...ORG, logo: { "@type": "ImageObject", url: `${SITE}/icon.svg` } },
      }}
    />
  );
}

export function FAQJsonLd({
  questions,
}: {
  questions: { question: string; answer: string }[];
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: questions.map((q) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: q.answer,
          },
        })),
      }}
    />
  );
}

export function HowToJsonLd({
  name,
  description,
  steps,
}: {
  name: string;
  description: string;
  steps: { name: string; text: string }[];
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "HowTo",
        name,
        description,
        step: steps.map((s, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: s.name,
          text: s.text,
        })),
      }}
    />
  );
}

export function WebApplicationJsonLd({
  name,
  description,
  url,
}: {
  name: string;
  description: string;
  url: string;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name,
        description,
        url,
        applicationCategory: "FinanceApplication",
        operatingSystem: "All",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      }}
    />
  );
}

export function DatasetJsonLd({
  name,
  description,
  url,
}: {
  name: string;
  description: string;
  url: string;
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Dataset",
        name,
        description,
        url,
        creator: ORG,
        isAccessibleForFree: true,
        variableMeasured: [
          "Gold price per troy ounce (USD)",
          "Gold price per gram (USD)",
          "Gold price per pennyweight (USD)",
          "Gold content per gram by karat (10K, 14K, 18K, 22K, 24K)",
        ],
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${SITE}/api/prices`,
        },
      }}
    />
  );
}

export function BreadcrumbJsonLd({
  items,
}: {
  items: { name: string; url: string }[];
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.name,
          item: item.url,
        })),
      }}
    />
  );
}

export function ServiceJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Service",
        name: "Gold value estimates and seller questions",
        serviceType: BUYING_OPEN ? "Gold buying" : "Gold value estimates",
        provider: { "@id": ORG_ID },
        description:
          "Free calculators for the gold content of jewelry, coins, dental gold and scrap, and a person in Austin, Texas, who answers questions by phone, email or appointment. An estimate is gold content before fees. It isn't an offer.",
        areaServed: { "@type": "Country", name: "United States" },
        url: SITE,
      }}
    />
  );
}

export function SpeakableJsonLd({
  url,
  cssSelectors,
}: {
  url: string;
  cssSelectors: string[];
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        url,
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: cssSelectors,
        },
      }}
    />
  );
}
