import Link from "next/link";
import { PanelLink } from "@/components/PanelLink";
import { PHONE_DISPLAY, TEL_HREF } from "@/lib/business";

/** The pair of actions used at the end of a page. tone="dark" is for a charcoal section. */
export function AskLaunch({ tone = "light" }: { tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <div className={dark ? "on-dark" : undefined}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <PanelLink view="value" href="/ask" className={`btn w-full sm:w-auto ${dark ? "btn-light" : "btn-primary"}`}>
          See what it&rsquo;s worth
        </PanelLink>
        <Link href="/sell" className={`btn w-full sm:w-auto ${dark ? "btn-ghost-light" : "btn-secondary"}`}>
          How selling works
        </Link>
      </div>
      <p className={`mt-5 font-body text-base ${dark ? "text-white/85" : "text-ink-2"}`}>
        No account needed. Rather talk? Call or text{" "}
        <a
          href={TEL_HREF}
          className={`whitespace-nowrap font-medium underline underline-offset-4 ${dark ? "text-white decoration-white/50" : "text-ink decoration-line-2"}`}
        >
          {PHONE_DISPLAY}
        </a>
        .
      </p>
    </div>
  );
}
