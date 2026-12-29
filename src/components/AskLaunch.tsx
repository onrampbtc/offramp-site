"use client";

import Link from "next/link";

/*
  The flagship's primary CTA: opens the Offramp panel in place (no
  navigation), falling back to /ask when the launcher hasn't loaded yet.
  The launcher itself is loaded sitewide by PanelLauncher in the root layout.
  tone="dark" is for the deep hero band; "light" for white sections.
*/
export function AskLaunch({ tone = "light" }: { tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          href="/ask"
          onClick={(e) => {
            if (window.AskOfframp?.open) {
              e.preventDefault();
              window.AskOfframp.open("value");
            }
          }}
          className={`btn w-full sm:w-auto ${dark ? "btn-light" : "btn-primary"}`}
        >
          See what it&rsquo;s worth
        </Link>
        <Link href="/sell" className={`btn w-full sm:w-auto ${dark ? "btn-ghost-light" : "btn-secondary"}`}>
          Sell gold for cash
        </Link>
      </div>
      <p className={`mt-5 font-body text-base ${dark ? "text-white/85" : "text-ink-2"}`}>
        Free. No account needed. Questions? Call or text{" "}
        <a
          href="tel:+15129835997"
          className={`whitespace-nowrap font-semibold underline underline-offset-4 ${
            dark ? "text-white decoration-white/50" : "text-ink decoration-line-2"
          }`}
        >
          (512) 983-5997
        </a>
        .
      </p>
    </div>
  );
}
