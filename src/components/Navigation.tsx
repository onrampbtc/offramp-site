"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lockup } from "@/components/Logo";

const NAV_LINKS = [
  { href: "/sell", label: "Sell gold" },
  { href: "/calculators", label: "What it's worth" },
  { href: "/learn", label: "Learn" },
  { href: "/family-vault", label: "Gold ledger" },
] as const;

const PHONE_DISPLAY = "(512) 983-5997";
const PHONE_HREF = `tel:${process.env.NEXT_PUBLIC_PHONE ?? "+15129835997"}`;

// Opens the panel in place when the launcher has loaded; otherwise the link
// goes to the full-page /ask flow.
function openPanel(e: React.MouseEvent) {
  if (window.AskOfframp?.open) {
    e.preventDefault();
    window.AskOfframp.open("value");
  }
}

export function Navigation() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-line bg-paper">
        <nav className="mx-auto flex h-[74px] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-7 lg:px-8">
          {/* Wordmark */}
          <Link href="/" aria-label="Offramp home" className="shrink-0">
            <Lockup />
          </Link>

          {/* Desktop links */}
          <ul className="hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map(({ href, label }) => {
              const active = pathname === href || pathname?.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`rounded-md px-3 py-2.5 font-body text-[15px] font-semibold transition-colors hover:bg-wash hover:text-ink ${
                      active ? "text-ink" : "text-gray-700"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Phone, then the one button */}
          <div className="ml-auto flex items-center gap-3 lg:gap-5">
            <a href={PHONE_HREF} className="block whitespace-nowrap text-right font-body leading-tight">
              <span className="block text-base font-semibold text-ink">{PHONE_DISPLAY}</span>
              <span className="hidden text-[13px] text-ink-2 sm:block">Call or text. Austin, Texas.</span>
            </a>
            <Link href="/ask" onClick={openPanel} className="btn btn-primary hidden lg:inline-flex">
              See what it&rsquo;s worth
            </Link>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              className="relative z-50 flex h-11 w-11 items-center justify-center rounded-lg text-ink transition-colors hover:bg-brand-50 lg:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              <div className="flex w-5 flex-col items-end gap-[5px]">
                <span
                  className={`block h-[2px] w-5 rounded-full bg-current transition-all duration-200 ${
                    mobileOpen ? "translate-y-[7px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[2px] w-5 rounded-full bg-current transition-all duration-200 ${
                    mobileOpen ? "opacity-0" : ""
                  }`}
                />
                <span
                  className={`block h-[2px] w-5 rounded-full bg-current transition-all duration-200 ${
                    mobileOpen ? "-translate-y-[7px] -rotate-45" : ""
                  }`}
                />
              </div>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-30 bg-ink/30 transition-opacity duration-200 lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeMobile}
        aria-hidden="true"
      />

      {/* Mobile panel */}
      <div
        className={`fixed right-0 top-0 z-30 flex h-full w-full max-w-sm flex-col bg-paper transition-transform duration-300 ease-out lg:hidden ${
          mobileOpen ? "translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="h-[74px] flex-shrink-0" />
        <div className="flex flex-1 flex-col px-6 pt-4">
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={closeMobile}
                  className="flex min-h-12 items-center rounded-lg px-4 py-3 font-body text-lg font-semibold text-ink transition-colors hover:bg-wash"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="my-6 h-px bg-line" />

          <Link
            href="/ask"
            onClick={(e) => {
              closeMobile();
              openPanel(e);
            }}
            className="btn btn-primary w-full"
          >
            See what it&rsquo;s worth
          </Link>
          <a href={PHONE_HREF} onClick={closeMobile} className="btn btn-secondary mt-3 w-full">
            Call or text {PHONE_DISPLAY}
          </a>
          <Link href="/consult" onClick={closeMobile} className="link mt-5 self-center text-base">
            Book a free call
          </Link>

          <p className="mt-auto pb-10 font-body text-sm leading-relaxed text-ink-2">
            Austin, Texas HQ. Online everywhere.
            <br />
            Free insured kits. Paid in USD or bitcoin. No obligation.
          </p>
        </div>
      </div>
    </>
  );
}
