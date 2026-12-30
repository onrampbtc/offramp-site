import { A, PageFrame, Section } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { InquiryForm } from "@/components/InquiryForm";
import { WhoRows } from "@/components/WhoRows";
import { pageMeta } from "@/lib/routes";

const PATH = "/contact";
const TITLE = "Talk to a person about your gold";
const DESCRIPTION =
  "Call or text (512) 983-5997, write to hello@offrampgold.com, or send a photo. Monday to Friday, 9 to 5 Central. Our Austin office is open by appointment.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Contact"
      eyebrow="Contact"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          Call or text during the week, send an email any time, or use the form below to add photos. A person reads every
          message. Asking is free, and it doesn&apos;t commit you to anything.
        </>
      }
      related={[
        { href: "/consult", label: "Book a free 15 minute call" },
        { href: "/austin", label: "Our Austin office" },
        { href: "/faq", label: "FAQ" },
        { href: "/about", label: "About Offramp" },
      ]}
    >
      <BuyingStatus />
      <Section title="How to reach us">
        <WhoRows />
        <p className="mt-4 font-body text-base text-ink-2">
          Please don&apos;t stop by without an appointment. <A href="/austin">What to know about the office</A>.
        </p>
      </Section>
      <div className="mt-14">
        <InquiryForm page="contact" heading="Send a photo or a note" />
      </div>
    </PageFrame>
  );
}
