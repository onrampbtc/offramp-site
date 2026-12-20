import type { Metadata } from "next";
import Link from "next/link";
import { InquiryForm } from "@/components/InquiryForm";
import { BreadcrumbJsonLd } from "@/components/JsonLd";

/*
  Content type: proof/intake · funnel stage: conversion.
  The human door — for sellers who would rather describe their gold, or
  send a photo, than fill in karats and grams.
*/

export const metadata: Metadata = {
  title: "Send a Photo of Your Gold for a Free Valuation",
  description:
    "Not sure what you have? Send a note or a photo of your gold jewelry, coins or scrap. A person replies with an honest range, usually within one business day. Free, no account, no obligation.",
  alternates: { canonical: "https://offrampgold.com/appraise" },
};

export default async function AppraisePage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <BreadcrumbJsonLd items={[{ name: "Home", url: "https://offrampgold.com" }, { name: "Send a photo", url: "https://offrampgold.com/appraise" }]} />
      <p className="label-maison text-gold-400">Free valuation · Austin, Texas</p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Not sure what you have? Send us a photo.
      </h1>
      <p className="mt-5 max-w-2xl font-body text-lg leading-relaxed text-ink-2">
        Inherited a jewelry box, found a coin, cleaning out a drawer? Describe it in your own words. A person reads every
        note, looks at every photo, and replies with an honest range and what we&apos;d pay. Nothing is bought until you see
        the assay and say yes.
      </p>

      <div className="mt-10">
        <InquiryForm page={from ? `appraise?from=${from}` : "appraise"} />
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {[
          { t: "What helps most", b: "A close-up of the stamp inside a ring or on a clasp (14K, 585, 750, 10K) and a rough weight if you have a kitchen scale." },
          { t: "What happens next", b: "We reply by email within one business day. If you want to sell, we send a free insured kit or book an Austin appointment." },
          { t: "Your photos", b: "Stored privately and used only to value your pieces. Never published or shared." },
        ].map((x) => (
          <div key={x.t} className="rounded-xl border border-line p-6">
            <h2 className="font-display text-lg font-semibold text-ink">{x.t}</h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">{x.b}</p>
          </div>
        ))}
      </div>

      <p className="mt-10 font-body text-sm text-ink-2">
        Prefer to do it yourself?{" "}
        <Link href="/ask" className="font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          Get an instant photo estimate
        </Link>{" "}
        or{" "}
        <Link href="/calculators" className="font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          use a calculator
        </Link>
        .
      </p>
    </div>
  );
}
