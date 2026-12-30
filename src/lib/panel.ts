/*
  Opening the panel from the site's own buttons. Every button is a real link
  first, so it still works before (or without) the launcher script.
*/

export interface PanelOptions {
  /** a karat already picked on the page, e.g. "14k" */
  karat?: string;
  /** "other" for marks outside the tiles, "plated" for GP or GF */
  mark?: string;
  /** go straight to the photo picker */
  photo?: boolean;
}

declare global {
  interface Window {
    AskOfframp?: {
      open?: (view?: string, options?: PanelOptions) => void;
      close?: () => void;
      setHidden?: (hidden: boolean) => void;
    };
  }
}

/** Opens the panel in place. Returns false when the launcher hasn't loaded, so the link should be followed. */
export function openPanel(e: { preventDefault: () => void } | null, view: string, options?: PanelOptions): boolean {
  if (typeof window === "undefined" || !window.AskOfframp?.open) return false;
  e?.preventDefault();
  window.AskOfframp.open(view, options);
  return true;
}
