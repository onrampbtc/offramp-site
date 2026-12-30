import { A, B, Bullets, P, PageFrame, Section } from "@/components/Article";
import { BUYING_OPEN } from "@/lib/business";
import { longDate, pageMeta, routeFor } from "@/lib/routes";

/* Terms for using the website. Terms for selling gold to Offramp are a
   separate document that has to exist before buying opens, and the owner
   should have a lawyer read both. */

const PATH = "/terms";
const TITLE = "Terms of use";
const DESCRIPTION =
  "The terms for using the Offramp website: what an estimate is and isn't, what you can use the site for, and who to write to.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Terms"
      eyebrow="Legal"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer={
        <>
          These terms cover this website and its free tools. The main one: every figure here is an estimate of gold content
          before fees. It isn&apos;t an offer to buy, an appraisal or advice. By using the site you agree to these terms.
        </>
      }
      related={[
        { href: "/privacy", label: "Privacy" },
        { href: "/contact", label: "Contact" },
      ]}
    >
      <p className="mt-4 font-body text-sm text-ink-3">Effective {longDate(routeFor(PATH).updated)}</p>

      <Section title="1. What the site does">
        <P>
          Offramp provides calculators, a photo reader for gold stamps, a gold ledger, articles, and a way to ask a person a
          question.{" "}
          {BUYING_OPEN
            ? "If you want to sell gold to us, separate written terms apply, and you'll get them before you send or bring anything."
            : "We aren't buying gold at this time. Joining the waiting list isn't an order, and it doesn't commit you or us to a sale."}
        </P>
      </Section>

      <Section title="2. Estimates">
        <Bullets
          items={[
            <>
              <B>They depend on what you enter.</B> A wrong weight or karat gives a wrong figure.
            </>,
            <>
              <B>The photo reader can be wrong.</B> It reads a mark. It doesn&apos;t test metal, and a mark can be false.
            </>,
            <>
              <B>Prices come from other companies.</B> They can be late or mistaken. Each figure shows its price and date.
            </>,
            <>
              <B>Nobody has to pay the figure shown.</B> A buyer will offer less than the gold content.
            </>,
          ]}
        />
      </Section>

      <Section title="3. Not advice">
        <P>
          Nothing here is investment, tax or legal advice, or a formal appraisal. For those, talk to a professional who knows
          your situation.
        </P>
      </Section>

      <Section title="4. Please don't mail us gold">
        <P>
          Don&apos;t send gold or anything valuable unless we&apos;ve agreed to it in writing first. We can&apos;t take
          responsibility for items sent without that.
        </P>
      </Section>

      <Section title="5. Using the site fairly">
        <Bullets
          items={[
            <>Be at least 18.</>,
            <>Send only photos and details you have the right to share.</>,
            <>Don&apos;t use the site to deal in stolen goods, to mislead anyone, or to break the law.</>,
            <>Don&apos;t overload it, get around its limits or try to reach data that isn&apos;t yours.</>,
          ]}
        />
      </Section>

      <Section title="6. Our content">
        <P>
          The text and design belong to Offramp. You may quote a passage with a link, and you may put the{" "}
          <A href="/widget">calculator</A> on your own site using the code we provide.
        </P>
      </Section>

      <Section title="7. Links to other sites">
        <P>We link to sources and to related sites. We don&apos;t control them and aren&apos;t responsible for what they say.</P>
      </Section>

      <Section title="8. Limits on liability">
        <P>
          The site and its tools are free and provided as they are, without warranties. To the extent the law allows, Offramp
          isn&apos;t liable for losses that come from relying on an estimate or from the site being unavailable or wrong.
        </P>
        {/* Carried over word for word from the January 2025 terms. Only the owner and a lawyer change these. */}
        <P>
          To the maximum extent permitted by law, Offramp shall not be liable for any indirect, incidental, special,
          consequential, or punitive damages arising from your use of our services. Our total liability shall not exceed the
          amount paid to you for the relevant transaction.
        </P>
        <P>
          You agree to indemnify and hold harmless Offramp, its officers, directors, employees, and agents from any claims,
          damages, losses, or expenses arising from your use of our services or violation of these Terms.
        </P>
      </Section>

      <Section title="9. Law and changes">
        <P>
          These Terms are governed by and construed in accordance with the laws of the United States. Any disputes arising from
          these Terms shall be resolved through binding arbitration.
        </P>
        <P>
          We may update these terms, and the date at the top will change when we do. Using the site after that means you accept
          the new ones.
        </P>
      </Section>

      <Section title="10. Questions">
        <P>
          Write to <A href="mailto:hello@offrampgold.com">hello@offrampgold.com</A>.
        </P>
      </Section>
    </PageFrame>
  );
}
