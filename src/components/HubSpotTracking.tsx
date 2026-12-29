"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/*
  HubSpot's tracking script for Offramp's own account (246721963, NA2):
  page views, sessions and traffic sources in HubSpot, tied to a contact once
  that person submits a form. Not loaded inside the panel iframe (it would
  count every panel open as a page view and can't see the host page anyway)
  or on the owner inbox.
*/
const SKIP = ["/panel", "/admin"];

export function HubSpotTracking() {
  const pathname = usePathname() ?? "/";
  const skip = SKIP.some((p) => pathname === p || pathname.startsWith(p + "/"));

  useEffect(() => {
    if (skip || document.getElementById("hs-script-loader")) return;
    const s = document.createElement("script");
    s.id = "hs-script-loader";
    s.src = "https://js-na2.hs-scripts.com/246721963.js";
    s.async = true;
    s.defer = true;
    document.body.appendChild(s);
  }, [skip]);

  // The script records the first page itself; tell it about later in-app navigations.
  useEffect(() => {
    if (skip) return;
    const w = window as unknown as { _hsq?: unknown[][] };
    w._hsq = w._hsq || [];
    w._hsq.push(["setPath", pathname]);
    w._hsq.push(["trackPageView"]);
  }, [pathname, skip]);

  return null;
}
