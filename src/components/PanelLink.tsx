"use client";

import Link from "next/link";
import { openPanel, type PanelOptions } from "@/lib/panel";

/** A link that opens the panel in place, and goes to `href` when the launcher isn't there. */
export function PanelLink({
  view,
  options,
  href,
  className,
  children,
  onOpen,
}: {
  view: "value" | "offer" | "ask" | "contact" | "book";
  options?: PanelOptions;
  href: string;
  className?: string;
  children: React.ReactNode;
  onOpen?: () => void;
}) {
  return (
    <Link
      href={href}
      className={className}
      prefetch={false}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        onOpen?.();
        openPanel(e, view, options);
      }}
    >
      {children}
    </Link>
  );
}
