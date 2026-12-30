import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { PanelClient } from "@/app/panel/PanelClient";
import { readPreset } from "@/app/panel/preset";
import "@/app/panel/panel.css";

/*
  /ask: the panel as a page of its own, for anyone who arrives by link, opens
  it in a new tab, or whose browser didn't load the launcher.
  ?karat= / ?mark= / ?photo=1 carry a choice made on the page before.
*/

export const metadata: Metadata = {
  title: "What Is My Gold Worth? Estimate It From the Stamp",
  description:
    "Pick the karat stamp, add the weight, and see the gold content at the day's price. Ask a question, check an offer, or reach a person in Austin, Texas.",
  alternates: { canonical: "https://offrampgold.com/ask" },
};

export default async function AskPage({
  searchParams,
}: {
  searchParams: Promise<{ karat?: string; mark?: string; photo?: string }>;
}) {
  const preset = readPreset(await searchParams);
  return (
    <div className="wrap py-10 lg:py-16">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://offrampgold.com" },
          { name: "What is my gold worth?", url: "https://offrampgold.com/ask" },
        ]}
      />
      <h1 className="text-[40px] text-ink lg:text-[64px]">What is my gold worth?</h1>
      <p className="lead mt-4">
        Read the karat stamp, weigh the piece, and this gives you the gold content at the day&rsquo;s price. It&rsquo;s an estimate before fees, not
        an offer. A person is one tap away the whole time.
      </p>
      <div className="mt-8 lg:mt-12">
        <PanelClient brand="offramp" page="/ask" initialView="value" explicitView preset={preset} inline />
      </div>
      <p className="mt-8 text-[15px] text-ink-2">
        Prefer a plain calculator? <Link href="/gold-calculator" className="link">Use the gold calculator</Link>.
      </p>
    </div>
  );
}
