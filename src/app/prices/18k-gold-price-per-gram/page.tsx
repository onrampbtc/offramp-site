import type { Metadata } from "next";
import { KaratPricePage, KARAT_PAGES } from "@/components/KaratPricePage";

// 1h: the daily 11:00 UTC spot row must reach the page the same morning.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "18k Gold Price Per Gram Today | Melt Value and What Buyers Pay",
  description:
    "18k gold price per gram, updated daily: melt value by weight, plus what pawn shops, mail-in buyers and Offramp pay. With a 30-day price history.",
  alternates: { canonical: "https://offrampgold.com/prices/18k-gold-price-per-gram" },
};

export default function Page() {
  return <KaratPricePage config={KARAT_PAGES["18k"]} />;
}
