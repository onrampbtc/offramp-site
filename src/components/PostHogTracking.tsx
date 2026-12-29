"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { startAnalytics, track, trackPageview } from "@/lib/analytics";

/** Starts PostHog and records a page view on every route change. Skips the owner inbox. */
export function PostHogTracking() {
  const pathname = usePathname() ?? "/";
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    startAnalytics();
    trackPageview();
  }, [pathname]);
  // The panel launcher (public/embed/ask.js) reports opens, closes and nudges as a DOM event.
  useEffect(() => {
    const onPanel = (e: Event) => {
      const d = (e as CustomEvent<{ event?: string; props?: Record<string, string | number | boolean | null> }>).detail;
      if (d && typeof d.event === "string" && /^(panel|nudge)_[a-z_]+$/.test(d.event)) track(d.event, d.props ?? {});
    };
    window.addEventListener("offramp-panel", onPanel);
    return () => window.removeEventListener("offramp-panel", onPanel);
  }, []);
  return null;
}
