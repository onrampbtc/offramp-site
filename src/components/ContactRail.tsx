"use client";

import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PanelLink } from "@/components/PanelLink";
import { track } from "@/lib/analytics";
import { PHONE_E164, TEL_HREF } from "@/lib/business";

// Pages with their own full-height flow or their own contact buttons.
const QUIET = ["/panel", "/ask", "/admin"];

/** Phones only, on every page. Text and Call reach a person. Ask opens the panel on the chat. */
export function ContactRail() {
  const pathname = usePathname() ?? "/";
  if (QUIET.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;
  const item = "flex min-h-[61px] items-center justify-center gap-2 text-[15px] font-medium text-ink active:bg-soft";
  return (
    <div className="rail fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-[#1f1d1a40] bg-white pb-[env(safe-area-inset-bottom)] min-[761px]:hidden">
      <a href={`sms:${PHONE_E164}`} className={item} onClick={() => track("rail_text_click", { page: pathname })}>
        <Icon name="text" />
        Text us
      </a>
      <a href={TEL_HREF} className={`${item} border-l border-line`} onClick={() => track("rail_call_click", { page: pathname })}>
        <Icon name="phone" />
        Call
      </a>
      <PanelLink view="ask" href="/ask" className={`${item} border-l border-line`} onOpen={() => track("rail_ask_click", { page: pathname })}>
        <Icon name="ask" />
        Ask AI
      </PanelLink>
    </div>
  );
}
