"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

declare global {
  interface Window {
    AskOfframp?: {
      open?: (view?: string) => void;
      close?: () => void;
      setHidden?: (hidden: boolean) => void;
    };
  }
}

/*
  Loads the same panel launcher the sister sites use (/embed/ask.js) on
  every page of offrampgold.com. Hidden where a button would get in the way:
  the panel itself, the full-page /ask flow, the ledger (its own forms sit
  where the button would) and the owner inbox.
*/
const QUIET = ["/panel", "/ask", "/admin", "/ledger"];

export function PanelLauncher() {
  const pathname = usePathname() ?? "/";
  const quiet = QUIET.some((p) => pathname === p || pathname.startsWith(p + "/"));

  useEffect(() => {
    if (window.AskOfframp?.setHidden) {
      window.AskOfframp.setHidden(quiet);
      return;
    }
    if (quiet || document.getElementById("offramp-panel-script")) return;
    const s = document.createElement("script");
    s.id = "offramp-panel-script";
    s.src = "/embed/ask.js";
    s.setAttribute("data-brand", "offramp");
    s.async = true;
    document.body.appendChild(s);
  }, [quiet]);

  return null;
}
