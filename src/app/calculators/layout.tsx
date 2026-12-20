import { SellNext } from "@/components/SellNext";

// Every calculator ends with the same bridge from melt value to a real offer.
export default function CalculatorsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <SellNext source="calculators" />
      <div className="h-16" />
    </>
  );
}
