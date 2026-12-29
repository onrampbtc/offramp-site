import Link from "next/link";
import { WhoRows } from "@/components/WhoRows";

/*
  Offramp has no customer reviews yet, so this page shows none. The earlier
  version of this page listed sample reviews, a rating and a seller count
  that were not real; they are removed. Real reviews go here when they exist.
*/
export default function ReviewsPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <p className="eyebrow">Reviews</p>
        <h1 className="mt-3 max-w-[18ch] text-4xl text-ink sm:text-5xl">No customer reviews yet</h1>
        <div className="rule" />
        <p className="lead">
          Offramp is new. It has no customer reviews yet, so this page does not
          show any. When customers leave reviews, they will be published here.
        </p>
      </section>

      <section className="border-y border-line bg-wash">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-20">
          <div>
            <p className="eyebrow">Who you are dealing with</p>
            <h2 className="mt-3 text-3xl text-ink sm:text-4xl">What you can check today</h2>
            <div className="rule" />
            <p className="lead">
              Until there are reviews to read, judge us on what you can verify
              yourself: a person you can call, an office you can visit by
              appointment, and a process written down before you send anything.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/how-it-works" className="btn btn-primary w-full sm:w-auto">
                How it works
              </Link>
              <Link href="/ask" className="btn btn-secondary w-full sm:w-auto">
                See what it&rsquo;s worth
              </Link>
            </div>
          </div>
          <WhoRows />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-3">
          {[
            { label: "Gold calculator", href: "/calculators" },
            { label: "Compare gold buyers", href: "/compare" },
            { label: "FAQ", href: "/faq" },
            { label: "About Offramp", href: "/about" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-full border border-line-2 px-5 py-2 font-body text-[15px] font-semibold text-gray-700 transition-colors hover:border-ink hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
