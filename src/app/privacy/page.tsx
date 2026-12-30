import { A, B, Bullets, P, PageFrame, Section } from "@/components/Article";
import { longDate, pageMeta, routeFor } from "@/lib/routes";

/* Describes what the site does today. The owner should have a lawyer read
   this before buying opens. */

const PATH = "/privacy";
const TITLE = "Privacy policy";
const DESCRIPTION =
  "What Offramp collects when you use this site, ask a question or send a photo, who handles it, and how to have it deleted.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Privacy"
      eyebrow="Legal"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          You can use the calculators without telling us who you are. If you write to us, we keep what you send so a person can
          answer. We don&apos;t sell personal information. To see, correct or delete yours, email{" "}
          <A href="mailto:hello@offrampgold.com">hello@offrampgold.com</A>.
        </>
      }
      related={[
        { href: "/terms", label: "Terms" },
        { href: "/contact", label: "Contact" },
      ]}
    >
      <p className="mt-4 font-body text-sm text-ink-3">Effective {longDate(routeFor(PATH).updated)}</p>

      <Section title="What we collect">
        <Bullets
          items={[
            <>
              <B>What you type into a form:</B> your name, email, phone, ZIP code, your note and what you tell us about your
              gold. Only the fields marked as needed are required.
            </>,
            <>
              <B>Photos.</B> When you ask us to read a stamp, the photo is sent to a service that reads it and we don&apos;t
              keep it from that step. If you then ask a person or save the piece, we store the photo privately with your
              request.
            </>,
            <>
              <B>Questions you ask in the chat,</B> so we can answer them and fix wrong answers.
            </>,
            <>
              <B>Your gold ledger,</B> if you make one: the pieces, weights, photos and the people you share it with.
            </>,
            <>
              <B>Price alerts:</B> your email and the price you picked.
            </>,
            <>
              <B>How the site is used:</B> pages viewed, the kind of device and browser, and your internet address. The
              address also helps us limit abuse.
            </>,
          ]}
        />
      </Section>

      <Section title="How we use it">
        <P>
          To answer you, send the alerts and updates you asked for, keep your ledger, run and fix the site, stop abuse, and meet
          legal duties. We don&apos;t use your photos in marketing.
        </P>
      </Section>

      <Section title="Who else handles it">
        <P>
          Other companies run parts of the site for us: hosting, the database, email, customer records, call booking, site
          statistics, and the software that reads photos and answers questions. They handle your information to do that work. We
          may also share it if the law requires it, or if the business is sold, in which case this policy would still apply to
          what we already hold.
        </P>
        <P>We don&apos;t sell or rent personal information.</P>
      </Section>

      <Section title="Cookies and storage in your browser">
        <P>
          Site statistics tools may set cookies. The gold ledger keeps a key in your browser so it can find your list again.
          You can clear both in your browser&apos;s settings. The calculators still work without them.
        </P>
      </Section>

      <Section title="How long we keep it, and your choices">
        <P>
          We keep messages and photos while we need them to help you or while the law says we must. You can ask us to show you,
          correct or delete what we hold, and you can stop emails with the link in them or by writing to us. We may need to
          check that a request really comes from you.
        </P>
      </Section>

      <Section title="Security">
        <P>
          Photos and requests are kept in private storage and sent over an encrypted connection. No system is perfect, so please
          don&apos;t send bank details, ID numbers or passwords through a form or the chat. We won&apos;t ask for them there.
        </P>
      </Section>

      <Section title="Children">
        <P>This site is for adults. We don&apos;t knowingly collect information from anyone under 18.</P>
      </Section>

      <Section title="Changes and questions">
        <P>
          If we change this policy we&apos;ll post it here with a new date. Write to{" "}
          <A href="mailto:hello@offrampgold.com">hello@offrampgold.com</A> with any question.
        </P>
      </Section>
    </PageFrame>
  );
}
