// Display helpers for the ledger. Formatting only: no figure is computed here.

export const usd = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const signedUsd = (n: number) => (n < 0 ? "-" : "+") + usd(Math.abs(n));

export const signedPct = (n: number) => (n < 0 ? "-" : "+") + Math.abs(n).toFixed(1) + "%";

export const grams = (g: number) => `${Number(g.toFixed(2))} g`;

export const pct = (purity: number) => `${(purity * 100).toFixed(1)}%`;

export const day = (iso: string, year = false) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(year ? { year: "numeric" } : {}),
  });

export const KARAT_LABEL: Record<string, string> = {
  "10k": "10K",
  "14k": "14K",
  "18k": "18K",
  "22k": "22K",
  "24k": "24K",
  "not-sure": "Karat not set",
  plated: "Plated or gold-filled",
};

export const KIND_LABEL: Record<string, string> = {
  ring: "Ring",
  chain: "Chain",
  coin: "Coin",
  bracelet: "Bracelet",
  dental: "Dental gold",
  other: "Piece",
};
