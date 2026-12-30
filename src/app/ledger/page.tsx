import type { Metadata } from "next";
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

  Sign-in: Supabase Auth. Google on this page once its client ID is set, an
  email link always, a 6-digit code behind a flag (docs/LOGIN-SETUP.md).
*/

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "The Gold Ledger | Track the Gold Content of Your Jewelry",
  description:
    "Keep every ring, chain and coin in one free, private list. See the gold content of each piece at the day's price and how it has changed. No password.",
  alternates: { canonical: "https://offrampgold.com/ledger" },
};

export default async function LedgerPage() {
  const table = isSupabaseConfigured() ? await perGramTable().catch(() => null) : null;
  return (
    <div className="lg">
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
