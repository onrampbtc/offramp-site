import { A, B, Bullets, P, PageFrame, Section } from "@/components/Article";
import { BuyingStatus } from "@/components/BuyingStatus";
import { WhoRows } from "@/components/WhoRows";
import { pageMeta } from "@/lib/routes";

const PATH = "/about";
const TITLE = "Who's behind this gold site?";
const DESCRIPTION =
  "Offramp is a small company in Austin, Texas that helps people find out what their gold is worth. Who you'd talk to, how our numbers are made, and what we don't do.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="About"
      eyebrow="About Offramp"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer={
        <>
          Offramp is a new company in Austin, Texas. We help people find out what their gold is worth and what to ask before
          they sell it. You can use the calculators without giving us your name, and you can talk to a person when you want one.
        </>
      }
      related={[
        { href: "/how-it-works", label: "How selling gold works" },
        { href: "/reviews", label: "Reviews" },
        { href: "/contact", label: "Contact" },
        { href: "/privacy", label: "Privacy" },
      ]}
    >
      <BuyingStatus />

      <Section title="Who you'd be dealing with">
        <WhoRows />
      </Section>

      <Section title="Why we started with the math">
        <P>
          Most people sell gold once or twice in their lives. The person across the counter does it every day. That gap is
          where people get hurt, and it closes quickly once you know three things: the weight, the karat and the price of gold.
          So we put those first and show the working.
        </P>
      </Section>

      <Section title="How our numbers are made">
        <Bullets
          items={[
            <>
              <B>Simple math.</B> Weight, times karat out of 24, times the gold price. No hidden step.{" "}
              <A href="/learn/how-gold-is-priced">Here&apos;s each part</A>.
            </>,
            <>
              <B>A dated price.</B> Every figure shows the gold price and the date behind it.
            </>,
            <>
              <B>Full value, before fees.</B> We show what the gold is worth, not what we or anyone else will pay.
            </>,
            <>
              <B>Software reads, it doesn&apos;t price.</B> The photo reader reads a stamp. That&apos;s all it does.
            </>,
          ]}
        />
      </Section>

      <Section title="What we don't do">
        <Bullets
          items={[
            <>We don&apos;t sell gold, coins or bars.</>,
            <>We don&apos;t tell you whether to sell, or guess where the price is going.</>,
            <>We don&apos;t show reviews, ratings or customer counts, because we don&apos;t have any yet.</>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
