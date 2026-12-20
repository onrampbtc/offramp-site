"use client";

import { createContext, useContext } from "react";
import type { PriceSeed } from "@/lib/price-seed";

const Ctx = createContext<PriceSeed | null>(null);

export function PriceSeedProvider({ seed, children }: { seed: PriceSeed | null; children: React.ReactNode }) {
  return <Ctx.Provider value={seed}>{children}</Ctx.Provider>;
}

export function usePriceSeed(): PriceSeed | null {
  return useContext(Ctx);
}
