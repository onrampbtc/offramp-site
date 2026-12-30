"use client";

import { useState, useEffect, useCallback } from "react";
import { usePriceSeed } from "@/components/PriceSeedProvider";

interface PriceData {
  goldPerOz: number;
  btcPrice: number;
  timestamp: number;
}

interface UseGoldPriceReturn {
  goldPerOz: number;
  btcPrice: number;
  lastUpdated: string;
  isLive: boolean;
  /** Date of the price in use, e.g. "December 29, 2026". Empty when there is none. */
  priceDate: string;
}

// Last-resort fallback, used only when the server could not seed a real price.
const FALLBACK_GOLD = 2950;
const FALLBACK_BTC = 88000;

export function useGoldPrice(): UseGoldPriceReturn {
  // The layout seeds the latest real price (≤1h old) so first paint and
  // crawlers see a true number; the browser then refreshes every 60s.
  const seed = usePriceSeed();
  const [prices, setPrices] = useState<PriceData>({
    goldPerOz: seed?.goldPerOz ?? FALLBACK_GOLD,
    btcPrice: seed?.btcPrice ?? FALLBACK_BTC,
    timestamp: seed ? Date.parse(seed.asOf) : 0,
  });
  const [isLive, setIsLive] = useState(Boolean(seed));
  const [lastUpdated, setLastUpdated] = useState("");

  const fetchPrices = useCallback(async () => {
    try {
      const res = await fetch("/api/prices");
      if (!res.ok) return;
      const data: PriceData = await res.json();

      // Only update if we got real prices
      if (data.goldPerOz > 0) {
        setPrices(data);
        setIsLive(true);
      }
    } catch {
      // Keep existing prices on error
    }

    setLastUpdated(
      new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    );
  }, []);

  useEffect(() => {
    // Fetch right after mount
    const first = setTimeout(fetchPrices, 0);

    // Then every 60 seconds
    const id = setInterval(fetchPrices, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [fetchPrices]);

  return {
    goldPerOz: prices.goldPerOz,
    btcPrice: prices.btcPrice,
    lastUpdated,
    isLive,
    priceDate:
      isLive && prices.timestamp
        ? new Date(prices.timestamp).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            timeZone: "America/Chicago",
          })
        : "",
  };
}
