"use client";

import Link from "next/link";

/*
  The flagship's primary CTA: opens the Offramp panel in place (no
  navigation), falling back to /ask when the launcher hasn't loaded yet.
  The launcher itself is loaded sitewide by PanelLauncher in the root layout.
*/
export function AskLaunch() {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/ask"
          onClick={(e) => {
            if (window.AskOfframp?.open) {
              e.preventDefault();
              window.AskOfframp.open("value");
            }
          }}
          className="rounded-full bg-ink px-7 py-3.5 font-body text-sm font-semibold text-paper transition-transform hover:opacity-90 active:scale-[0.98]"
        >
          See what it&rsquo;s worth
        </Link>
        <Link
          href="/sell"
          className="rounded-full border border-line-2 px-7 py-3.5 font-body text-sm font-semibold text-ink transition-colors hover:border-ink active:scale-[0.98]"
        >
          Sell gold for cash
        </Link>
      </div>
      <p className="mt-3 font-body text-sm text-ink-2">
        Free. No account needed. Questions? Call or text{" "}
        <a href="tel:+15129835997" className="font-semibold text-ink underline decoration-line-2 underline-offset-4">(512) 983-5997</a>.
      </p>
    </div>
  );
}
