import Link from "next/link";
import { BUYING_OPEN } from "@/lib/business";

/** One plain line on whether Offramp is buying, for any page about selling. */
export function BuyingStatus() {
  return (
    <p className="mt-6 max-w-3xl rounded-xl border border-line bg-raise p-5 font-body text-base leading-relaxed text-ink-2">
      {BUYING_OPEN ? (
        <>
          We&apos;re buying gold by mail and by appointment in Austin.{" "}
          <Link href="/get-kit" className="link">
            Tell us what you have
          </Link>{" "}
          and we&apos;ll write back with the terms before you send or bring anything.
        </>
      ) : (
        <>
          We aren&apos;t buying gold yet. You can still find out what yours is worth, ask a person about it, or{" "}
          <Link href="/get-kit" className="link">
            join the waiting list
          </Link>
          . Please don&apos;t mail us anything.
        </>
      )}
    </p>
  );
}
