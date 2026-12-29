import type { Metadata } from "next";
import localFont from "next/font/local";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { isSupabaseConfigured } from "@/lib/supabase";
import { perGramTable } from "@/lib/ledger";
import { LedgerClient } from "./LedgerClient";
import "./ledger.css";

/*
  /ledger: The Gold Ledger.
  Content type: proof asset (the product surface) · funnel stage: retention.

  Signed out, this page says what the ledger does, shows today's price per
  gram by karat (from the stored daily gold price, through src/lib/ask.ts)
  and offers sign-in. Signed in, it is the ledger home: each piece with its
  karat, grams, price per gram, gold content and change since saved, a total,
  and a value-over-time line.

  Look: the panel's visual system (ledger.css), not the site's Estate Paper.
  Sign-in: Supabase Auth. Email link always; 6-digit code and Google behind
  flags (docs/LOGIN-SETUP.md).
*/

const inter = localFont({ src: "../../fonts/Inter-latin.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "The Gold Ledger | Track the Gold Content of Your Jewelry",
  description:
    "List each piece by karat and weight and see today's price per gram, its gold content, and the change since you saved it. Sign in with your email. No password.",
  alternates: { canonical: "https://offrampgold.com/ledger" },
};

export default async function LedgerPage() {
  const table = isSupabaseConfigured() ? await perGramTable().catch(() => null) : null;
  return (
    <div className={`lg ${inter.variable}`}>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "The Gold Ledger", url: "https://offrampgold.com/ledger" },
        ]}
      />
      <LedgerClient table={table} />
    </div>
  );
}
