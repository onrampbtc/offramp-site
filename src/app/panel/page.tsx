import type { Metadata } from "next";
import localFont from "next/font/local";
import { normalizeBrand } from "@/lib/ask";
import { PanelClient, type PanelView } from "./PanelClient";
import "./panel.css";

/*
  /panel: the Offramp panel, shown inside the corner widget on all three
  sites (see public/embed/ask.js). Not a destination page: noindex, and the
  fixed layer in panel.css covers the site chrome from the root layout.

  ?brand= tags where the visitor is (offramp | goldbuyer | goldvsbitcoin),
  ?page= is the path they were on, ?view= opens a specific step.
*/

const inter = localFont({ src: "../../fonts/Inter-latin.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });

export const metadata: Metadata = {
  title: "Offramp panel",
  robots: { index: false, follow: false },
};

const VIEWS: PanelView[] = ["home", "value", "offer", "ask", "contact", "book"];

export default async function PanelPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; page?: string; view?: string }>;
}) {
  const p = await searchParams;
  const brand = normalizeBrand(p.brand);
  // Each site's button makes a promise ("What's yours worth?", "Check an offer",
  // "Ask a question"); the panel opens on that step. Back shows the full menu.
  const FIRST: Record<string, PanelView> = { offramp: "value", goldbuyer: "offer", goldvsbitcoin: "ask" };
  const explicit = VIEWS.includes(p.view as PanelView);
  const view = explicit ? (p.view as PanelView) : FIRST[brand];
  const page = typeof p.page === "string" ? p.page.replace(/[^\w\-./]/g, "").slice(0, 120) : "";
  return (
    <div className={inter.variable}>
      <PanelClient brand={brand} page={page} initialView={view} explicitView={explicit} />
    </div>
  );
}
