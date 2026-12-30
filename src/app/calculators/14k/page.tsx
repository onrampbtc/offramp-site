import { KaratCalculatorPage, karatCalcMeta } from "@/components/KaratCalculatorPage";

export const revalidate = 3600;
export const metadata = karatCalcMeta("14k");

export default function Page() {
  return <KaratCalculatorPage k="14k" />;
}
