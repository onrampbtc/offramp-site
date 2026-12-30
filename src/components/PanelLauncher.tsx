"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import "@/lib/panel"; // window.AskOfframp

/*
  Loads the same panel launcher the sister sites use (/embed/ask.js) on
  every page of offrampgold.com. Hidden where a button would get in the way:
  the panel itself, the full-page /ask flow and the owner inbox. On the ledger
  the button stays off too, since its own forms sit there, but the page's own
  links can still open the panel.
*/
const QUIET = ["/panel", "/ask", "/admin", "/ledger"];
const NEVER = ["/panel", "/admin"];

export function PanelLauncher() {
  const pathname = usePathname() ?? "/";
  const on = (list: string[]) => list.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const quiet = on(QUIET);
  const never = on(NEVER);

  useEffect(() => {
    if (window.AskOfframp?.setHidden) {
      window.AskOfframp.setHidden(quiet);
      return;
    }
    if (never || document.getElementById("offramp-panel-script")) return;
    const s = document.createElement("script");
    s.id = "offramp-panel-script";
    s.src = "/embed/ask.js";
    s.setAttribute("data-brand", "offramp");
    s.setAttribute("data-phone", "off"); // phones have the contact bar
    s.async = true;
    if (quiet) s.onload = () => window.AskOfframp?.setHidden?.(true);
    document.body.appendChild(s);
  }, [quiet, never]);

  return null;
}
