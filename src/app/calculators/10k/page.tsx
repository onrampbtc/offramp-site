import { KaratCalculatorPage, karatCalcMeta } from "@/components/KaratCalculatorPage";

export const revalidate = 3600;
export const metadata = karatCalcMeta("10k");

export default function Page() {
  return <KaratCalculatorPage k="10k" />;
}
