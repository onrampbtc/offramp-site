import Image from "next/image";
import Link from "next/link";
import { A, Bullets, P, PageFrame, Section, type Faq } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { InquiryForm } from "@/components/InquiryForm";
import { JsonLd } from "@/components/JsonLd";
import { BUYING_OPEN, EMAIL_ADDRESS, HOURS, PHONE_DISPLAY, PHONE_E164, TEL_HREF } from "@/lib/business";
import { SITE, pageMeta } from "@/lib/routes";

const PATH = "/austin";
const TITLE = "Selling gold in Austin, Texas";
const DESCRIPTION =
  "How to find out what your gold is worth in Austin before you sell it: what to bring, what to ask a local buyer, and how to meet with us downtown by appointment.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const FAQS: Faq[] = [
  {
    question: "Can I walk in?",
    answer:
      "No. The office is by appointment only. Call or text (512) 983-5997 first, Monday to Friday, 9 to 5 Central.",
  },
  {
    question: "Can I sell gold to Offramp in Austin today?",
    answer: BUYING_OPEN
      ? "Yes, by appointment. Tell us what you have first, so we can say whether it's worth the drive and explain the terms before you come."
      : "Not yet. We can tell you what your gold is worth and help you judge an offer from someone else. Join the waiting list and we'll write when that changes.",
  },
  {
    question: "What should I bring to any gold buyer in Austin?",
    answer:
      "The gold sorted by karat, your own weights, the gold content you worked out, and a government photo ID. Buyers often have to record who sold them a piece.",
  },
  {
    question: "Where can I sell gold in Austin besides Offramp?",
    answer:
      "Jewelers, coin dealers and pawn shops around town buy gold. Get written offers from at least two on the same day, and ask each one to weigh and test in front of you.",
  },
];

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Austin"
      eyebrow="Downtown Austin"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          Before you drive anywhere, weigh your gold, read the stamps and work out what the gold is worth. Then get two written
          offers from Austin buyers on the same day. We&apos;re downtown at 500 W 2nd St, by appointment, and we&apos;ll look at
          what you have for free.
        </>
      }
      faqs={FAQS}
      related={[
        { href: "/blog/best-place-to-sell-gold", label: "Best place to sell gold" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/learn/texas-gold-legal-tender", label: "Texas gold legal tender" },
        { href: "/contact", label: "Contact" },
      ]}
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          "@id": `${SITE}/austin#office`,
          name: "Offramp",
          url: `${SITE}${PATH}`,
          telephone: PHONE_E164,
          email: EMAIL_ADDRESS,
          address: {
            "@type": "PostalAddress",
            streetAddress: "500 W 2nd St Ste 1900",
            addressLocality: "Austin",
            addressRegion: "TX",
            postalCode: "78701",
            addressCountry: "US",
          },
          openingHoursSpecification: {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            opens: "09:00",
            closes: "17:00",
          },
          description: "Helps people find out what their gold is worth. Office in downtown Austin, by appointment only.",
        }}
      />

      <BuyingStatus />

      <figure className="mt-10">
        <div className="relative aspect-[21/9] overflow-hidden rounded-xl">
          <Image
            src="/photos/austin/meeting-room-19th-floor.jpg"
            alt="Glass-walled meeting room on the 19th floor with a view of downtown Austin"
            fill
            sizes="(min-width: 896px) 832px, 100vw"
            className="object-cover"
          />
        </div>
        <figcaption className="mt-2 font-body text-sm text-ink-3">The 19th-floor meeting rooms at 500 W 2nd St.</figcaption>
      </figure>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-raise p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-ink">Make an appointment</h2>
          <address className="mt-4 space-y-1 font-body text-base not-italic text-ink-2">
            <p>500 W 2nd St Ste 1900</p>
            <p>Austin, TX 78701</p>
            <p>{HOURS}. By appointment.</p>
          </address>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={TEL_HREF} className="btn btn-primary">
              {PHONE_DISPLAY}
            </a>
            <Link href="/consult" className="btn btn-secondary">
              Book a free call
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-raise p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-ink">What to bring</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 font-body text-base leading-relaxed text-ink-2">
            <li>Your gold, sorted by karat if you can. Unsorted is fine.</li>
            <li>Any boxes, papers, receipts or old appraisals.</li>
            <li>Anyone else in the family who has a say.</li>
          </ul>
        </div>
      </div>

      <Section title="Before you visit any Austin gold buyer">
        <P>
          Ten minutes at home changes the conversation. Sort by the stamp, weigh each pile in grams, and run it through the{" "}
          <A href="/gold-calculator">gold calculator</A>. Write down the result with the price and the date.
        </P>
        <Bullets
          items={[
            <>Ask the shop for its price per gram for each karat, not one price for the bag.</>,
            <>Watch the scale, and check that it&apos;s set to grams.</>,
            <>Ask for the offer in writing, then take it to a second shop.</>,
            <>Keep coins, watches and signed pieces out of the bag until a specialist has seen them.</>,
          ]}
        />
      </Section>

      <div className="mt-14">
        <InquiryForm page="austin" heading="Send a photo before you drive" />
      </div>
    </PageFrame>
  );
}
