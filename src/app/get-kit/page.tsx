import { PageFrame, Section, Bullets, A } from "@/components/Article";
import { MailInForm } from "@/components/MailInForm";
import { BUYING_OPEN } from "@/lib/business";
import { pageMeta } from "@/lib/routes";

const TITLE = BUYING_OPEN ? "Sell gold by mail" : "Mail-in gold waiting list";
const DESCRIPTION = BUYING_OPEN
  ? "Tell us what you have. A person replies to confirm the details before anything ships."
  : "We aren't buying gold by mail yet. Tell us what you have and a person replies. We'll write when mail-in opens.";

export const metadata = pageMeta("/get-kit", TITLE, DESCRIPTION);

export default function GetKitPage() {
  return (
    <PageFrame
      path="/get-kit"
      crumb={BUYING_OPEN ? "Sell by mail" : "Mail-in waiting list"}
      eyebrow="Sell by mail"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        BUYING_OPEN
          ? "Tell us what you have. A person replies to confirm your address and what you're sending before anything ships."
          : "Tell us what you have; a person replies. We'll write when mail-in opens. We aren't buying gold yet, so please don't send any. Joining the list costs nothing and you don't have to sell."
      }
      related={[
        { href: "/sell", label: "Ways to sell gold" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/appraise", label: "Send a photo instead" },
      ]}
    >
      <div className="mt-10">
        <MailInForm />
      </div>
      <Section title="What to do while you wait">
        <Bullets
          items={[
            <>
              Weigh each karat separately and put it through the <A href="/gold-calculator">gold calculator</A>. Write the
              numbers down.
            </>,
            <>
              Take a clear photo of each piece and each stamp. You&apos;ll want both before you send gold to anyone, by any
              method.
            </>,
            <>
              Read <A href="/learn/comparing-gold-offers">how to compare gold offers</A>. It lists what to ask a mail-in
              buyer in writing before you ship.
            </>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
