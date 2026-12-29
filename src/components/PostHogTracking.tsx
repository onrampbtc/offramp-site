"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { startAnalytics, trackPageview } from "@/lib/analytics";

/** Starts PostHog and records a page view on every route change. Skips the owner inbox. */
export function PostHogTracking() {
  const pathname = usePathname() ?? "/";
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    startAnalytics();
    trackPageview();
  }, [pathname]);
  return null;
}
