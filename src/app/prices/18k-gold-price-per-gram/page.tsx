import { KaratPricePage, KARAT_PAGES, karatPriceMeta } from "@/components/KaratPricePage";

// One hour, so the daily price row reaches the page the same morning.
export const revalidate = 3600;
export const metadata = karatPriceMeta("18k");

export default function Page() {
  return <KaratPricePage config={KARAT_PAGES["18k"]} />;
}
