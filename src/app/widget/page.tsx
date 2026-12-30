import { A, Bullets, PageFrame, Section } from "@/components/Article";
import { CopyCode } from "@/components/CopyCode";
import { pageMeta } from "@/lib/routes";

const PATH = "/widget";
const TITLE = "Free gold calculator for your website";
const DESCRIPTION =
  "Add a gold calculator to your site with one piece of code. It shows the gold content of a piece by karat and weight, with the price and date it used.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

const EMBED_CODE = `<iframe
  src="https://offrampgold.com/embed/calculator.html"
  width="100%"
  height="520"
  style="border:0;max-width:460px"
  title="Gold calculator by Offramp"
  loading="lazy"
></iframe>`;

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Calculator for your site"
      eyebrow="For website owners"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      next={false}
      answer="Copy the code below into any page. Your readers pick a karat, type a weight in grams and see what the gold is worth, with the gold price and date behind it. It's free. It shows the full value of the gold, not an offer."
      related={[
        { href: "/gold-calculator", label: "The full calculator" },
        { href: "/learn/how-gold-is-priced", label: "How the math works" },
        { href: "/contact", label: "Contact" },
      ]}
    >
      <Section title="Preview">
        <iframe
          src="/embed/calculator.html"
          width="100%"
          height="520"
          style={{ border: 0, maxWidth: 460 }}
          title="Gold calculator preview"
          loading="lazy"
        />
      </Section>
      <Section title="The code">
        <CopyCode code={EMBED_CODE} />
      </Section>
      <Section title="Good to know">
        <Bullets
          items={[
            <>The price comes from our site and refreshes every few minutes while the page is open.</>,
            <>The calculator sets no cookies and collects no names or emails.</>,
            <>You can preset it. Add ?k=18k&amp;g=25 to the address for 18K and 25 grams.</>,
            <>Please leave the link to Offramp in place.</>,
            <>
              Something not working? <A href="/contact">Tell us</A>.
            </>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
