import { isValidKarat } from "@/lib/ask";
import type { Preset } from "./PanelClient";

/** What the visitor already picked on the page that opened the panel. Anything unexpected is dropped. */
export function readPreset(p: { karat?: string | string[]; mark?: string | string[]; photo?: string | string[] }): Preset | undefined {
  const karat = typeof p.karat === "string" && isValidKarat(p.karat) ? p.karat : undefined;
  const mark = p.mark === "other" || p.mark === "plated" ? p.mark : undefined;
  const photo = p.photo === "1" || undefined;
  return karat || mark || photo ? { karat, mark, photo } : undefined;
}
