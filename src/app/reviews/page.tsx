import { A, Bullets, PageFrame, Section } from "@/components/Article";
import { WhoRows } from "@/components/WhoRows";
import { pageMeta } from "@/lib/routes";

/*
  There are no customer reviews yet, so this page shows none and carries no
  rating data. Real reviews go here when they exist, with their source.
*/

const PATH = "/reviews";
const TITLE = "No customer reviews yet";
const DESCRIPTION =
  "Offramp is new and has no customer reviews. Here's what you can check for yourself today, and how to look up any gold buyer.";
export const metadata = pageMeta(PATH, TITLE, DESCRIPTION);

export default function Page() {
  return (
    <PageFrame
      path={PATH}
      crumb="Reviews"
      eyebrow="Reviews"
      title={TITLE}
      description={DESCRIPTION}
      article={false}
      answer="Offramp is new and hasn't had customers yet, so there's nothing to show. When people leave reviews, we'll publish them here with where they came from. Until then, judge us on what you can check yourself."
      related={[
        { href: "/about", label: "About Offramp" },
        { href: "/how-it-works", label: "How selling gold works" },
        { href: "/learn/comparing-gold-offers", label: "How to compare gold offers" },
        { href: "/faq", label: "FAQ" },
      ]}
    >
      <Section title="What you can check today">
        <WhoRows />
      </Section>
      <Section title="How to read reviews of any gold buyer">
        <Bullets
          items={[
            <>Read the worst ones first, and see whether the business answered.</>,
            <>Look for the price. A review that says &ldquo;fast and friendly&rdquo; doesn&apos;t tell you what share they paid.</>,
            <>Be careful with a wall of five-star reviews from the same week.</>,
            <>
              Then do the math on your own offer. <A href="/calculators/pawn-comparison">It takes a minute</A>, and it beats
              anyone&apos;s opinion.
            </>,
          ]}
        />
      </Section>
    </PageFrame>
  );
}
