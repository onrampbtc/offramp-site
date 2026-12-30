"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";
import { Lockup } from "@/components/Logo";
import { PanelLink } from "@/components/PanelLink";
import { HOURS, PHONE_DISPLAY, TEL_HREF } from "@/lib/business";

const LINKS = [
  { href: "/sell", label: "Sell gold" },
  { href: "/gold-calculator", label: "What it’s worth" },
  { href: "/ledger", label: "Gold Ledger" },
  { href: "/learn", label: "Journal" },
] as const;

const hasSession = () => {
  try {
    return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k));
  } catch {
    return false;
  }
};
const onStorage = (fn: () => void) => {
  window.addEventListener("storage", fn);
  return () => window.removeEventListener("storage", fn);
};

export function Navigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "/";
  const menuButton = useRef<HTMLButtonElement>(null);
  const home = pathname === "/";
  // A signed-in browser keeps Supabase's session key, so the link can say what it opens.
  const known = useSyncExternalStore(onStorage, hasSession, () => false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  // Home opens on black, with the header inside it. An open menu puts it back on paper.
  const dark = home && !open;
  const text = dark ? "text-white" : "text-ink";
  const hover = dark ? "hover:text-gilt" : "hover:text-oxblood";
  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className={`relative z-40 ${dark ? "on-dark" : "bg-paper"}`}>
      <div className="wrap">
        <div className={`flex h-[68px] items-center gap-5 border-b lg:h-[88px] lg:gap-12 ${dark ? "border-white/20" : "border-line"}`}>
          <Link href="/" aria-label="Offramp home" className={`flex min-h-11 shrink-0 items-center ${text}`} style={dark ? ({ "--seal": "#E3C188" } as React.CSSProperties) : undefined} onClick={close}>
            <Lockup textClass="text-[1.375rem] lg:text-[1.75rem]" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-8">
              {LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current(href) ? "page" : undefined}
                    className={`flex min-h-11 items-center text-[15px] underline-offset-[7px] ${hover} ${
                      current(href) ? "text-oxblood underline decoration-1" : text
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Phones: the two pages people come back for, always in reach */}
          <div className="ml-auto flex items-center gap-4 min-[360px]:gap-5 lg:hidden">
            <Link href="/sell" className={`hidden min-h-11 items-center text-[15px] min-[400px]:flex ${text}`}>
              Sell gold
            </Link>
            <Link href="/ledger" className={`flex min-h-11 items-center text-[15px] ${text}`}>
              Gold Ledger
            </Link>
          </div>

          <div className="flex items-center gap-7 lg:ml-auto">
            <Link href="/ledger#sign-in" className={`hidden min-h-11 items-center gap-2.5 text-[15px] lg:flex ${text} ${hover}`}>
              <Icon name="person" className="!h-[18px] !w-[18px]" />
              {known ? "Your ledger" : "Sign in"}
            </Link>
            <PanelLink view="contact" href="/contact" className={`btn ${dark ? "btn-ghost-light" : "btn-primary"} !hidden !min-h-11 !px-5 !py-2.5 !text-[15px] lg:!inline-flex`}>
              <Icon name="phone" className="!h-[17px] !w-[17px]" />
              Talk with a live person
            </PanelLink>
            <button
              ref={menuButton}
              type="button"
              onClick={() => setOpen((v) => !v)}
              className={`-mr-2.5 flex h-11 w-11 items-center justify-center lg:hidden ${text}`}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="site-menu"
            >
              <span className="flex w-[22px] flex-col gap-[7px]" aria-hidden="true">
                <span className={`block h-[1.5px] w-full bg-current transition-transform duration-200 ${open ? "translate-y-[4.25px] rotate-45" : ""}`} />
                <span className={`block h-[1.5px] w-full bg-current transition-transform duration-200 ${open ? "-translate-y-[4.25px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
      </div>

      <div
        id="site-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full h-[calc(100dvh-68px)] overflow-y-auto bg-paper pb-28 lg:hidden"
      >
        <nav aria-label="Menu" className="wrap pt-3">
          <ul>
            {LINKS.map(({ href, label }) => (
              <li key={href} className="border-b border-line">
                <Link href={href} onClick={close} className="flex min-h-[68px] items-center justify-between font-display text-[28px] text-ink">
                  {label}
                  <Icon name="arrow" className="text-bronze" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/ledger#sign-in" onClick={close} className="mt-5 flex min-h-12 items-center gap-3 text-base text-ink">
            <Icon name="person" />
            {known ? "Open your Gold Ledger" : "Sign in to your Gold Ledger"}
          </Link>
          <PanelLink view="contact" href="/contact" onOpen={close} className="btn btn-primary mt-4 w-full">
            <Icon name="phone" />
            Talk with a live person
          </PanelLink>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-2">
            <a href={TEL_HREF} className="link">{PHONE_DISPLAY}</a>
            <br />
            {HOURS}
          </p>
        </nav>
      </div>
    </header>
  );
}
