import Link from "next/link";
import { ArticleJsonLd, BreadcrumbJsonLd, FAQJsonLd } from "@/components/JsonLd";
import { SITE, longDate, routeFor } from "@/lib/routes";
import { BUYING_OPEN, PHONE_DISPLAY, TEL_HREF } from "@/lib/business";

/*
  The frame for every reading page: breadcrumb, question as the title, the
  answer straight after it, byline with real dates, body, questions, sources
  and a way to reach a person. Server-rendered, no client code.

  The FAQ text and its structured data come from one array, and the dates
  from src/lib/routes.ts, so what a search engine reads is what a person sees.
*/

export interface Faq {
  question: string;
  answer: string;
}
export interface Source {
  name: string;
  href: string;
  /** what the source supports, in a few words */
  note?: string;
}

export const LINK = "text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink";

/** A text link: internal routes stay in the app, others open as plain links. */
export function A({ href, children }: { href: string; children: React.ReactNode }) {
  return /^(https?:|mailto:|tel:)/.test(href) ? (
    <a href={href} className={LINK}>
      {children}
    </a>
  ) : (
    <Link href={href} className={LINK}>
      {children}
    </Link>
  );
}

export function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 max-w-3xl space-y-4" id={id}>
      <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="font-body text-base leading-relaxed text-ink-2">{children}</p>;
}

export function Bullets({ items, ordered = false }: { items: React.ReactNode[]; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag
      className={`${ordered ? "list-decimal" : "list-disc"} space-y-3 pl-6 font-body text-base leading-relaxed text-ink-2`}
    >
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </Tag>
  );
}

export const B = ({ children }: { children: React.ReactNode }) => (
  <strong className="font-semibold text-ink">{children}</strong>
);

/** First column reads left, the rest right, unless `text` is set. */
export function Table({
  head,
  rows,
  caption,
  text = false,
}: {
  head: string[];
  rows: React.ReactNode[][];
  caption?: string;
  text?: boolean;
}) {
  const wide = head.length > 3; // tighter on a phone, so no figure is hidden
  const pad = wide ? "px-1.5 first:pl-3 last:pr-3 sm:px-5 sm:first:pl-5 sm:last:pr-5" : "px-3 sm:px-5";
  const side = (i: number) => (i > 0 && !text ? "text-right" : "");
  return (
    <figure className="mt-6">
      <div className="overflow-x-auto rounded-xl border border-line bg-raise">
        <table className={`w-full text-left ${wide ? "max-sm:text-[13px]" : ""}`}>
          <thead>
            <tr className="border-b border-line">
              {head.map((h, i) => (
                <th key={h} scope="col" className={`label-caps py-4 align-bottom ${pad} ${wide ? "max-sm:!text-[10px] max-sm:!tracking-normal" : ""} ${side(i)}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((c, i) => (
                  <td
                    key={i}
                    className={`py-3 align-top font-body tabular-nums ${pad} ${wide ? "text-[13px] sm:text-sm" : "text-sm"} ${i === 0 ? "text-ink" : "text-ink-2"} ${side(i)}`}
                  >
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && <figcaption className="mt-3 font-body text-sm text-ink-3">{caption}</figcaption>}
    </figure>
  );
}

/** Worked arithmetic, one step per line. */
export function Worked({ title, lines, note }: { title: string; lines: [string, string][]; note?: string }) {
  return (
    <div className="mt-6 rounded-xl border border-line bg-raise p-6">
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {lines.map(([k, v]) => (
          <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
            <dt className="font-body text-sm text-ink-2">{k}</dt>
            <dd className="font-body text-base tabular-nums text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-3 font-body text-sm text-ink-3">{note}</p>}
    </div>
  );
}

export function FaqBlock({ items, title = "Questions people ask" }: { items: Faq[]; title?: string }) {
  return (
    <section className="mt-14 max-w-3xl">
      <FAQJsonLd questions={items} />
      <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
      <div className="mt-6 space-y-4">
        {items.map((f) => (
          <div key={f.question} className="rounded-xl border border-line bg-raise p-6">
            <h3 className="font-display text-lg font-semibold text-ink">{f.question}</h3>
            <p className="mt-2 font-body text-base leading-relaxed text-ink-2">{f.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Sources({ items }: { items: Source[] }) {
  return (
    <section className="mt-12 max-w-3xl">
      <h2 className="font-display text-xl font-semibold text-ink">Sources</h2>
      <ul className="mt-3 list-disc space-y-2 pl-6 font-body text-sm leading-relaxed text-ink-2">
        {items.map((s) => (
          <li key={s.href}>
            <A href={s.href}>{s.name}</A>
            {s.note ? `: ${s.note}` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What a person can do next. Says plainly that buying isn't open while it isn't. */
export function PersonNext({ title = "Want a second pair of eyes?" }: { title?: string }) {
  return (
    <section className="mt-14 rounded-xl border border-line bg-raise p-6 sm:p-8">
      <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-2xl font-body text-base leading-relaxed text-ink-2">
        Send a photo or a note and a person will answer. It&apos;s free, and you don&apos;t have to sell anything.
        {!BUYING_OPEN && " We aren't buying gold yet, so there's nothing for us to push."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href="/appraise" className="btn btn-primary">
          Ask a person
        </Link>
        <Link href="/gold-calculator" className="btn btn-secondary">
          Use the calculator
        </Link>
        <span className="font-body text-sm text-ink-2">
          Or call or text{" "}
          <a href={TEL_HREF} className="link whitespace-nowrap">
            {PHONE_DISPLAY}
          </a>
          , Monday to Friday, 9 to 5 Central.
        </span>
      </div>
    </section>
  );
}

export function Related({ links }: { links: { href: string; label: string }[] }) {
  return (
    <nav aria-label="Related pages" className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6">
      {links.map((l) => (
        <span key={l.href} className="font-body text-sm">
          <A href={l.href}>{l.label}</A>
        </span>
      ))}
    </nav>
  );
}

export function PageFrame({
  path,
  crumb,
  parent,
  eyebrow,
  title,
  answer,
  description,
  article = true,
  faqs,
  faqTitle,
  sources,
  related,
  next = true,
  nextTitle,
  children,
}: {
  path: string;
  /** short name for the breadcrumb */
  crumb: string;
  parent?: { name: string; path: string };
  eyebrow?: string;
  title: string;
  /** the direct answer, with its limits */
  answer: React.ReactNode;
  description: string;
  /** false for service pages, which get no Article data or byline */
  article?: boolean;
  faqs?: Faq[];
  faqTitle?: string;
  sources?: Source[];
  related?: { href: string; label: string }[];
  next?: boolean;
  nextTitle?: string;
  children?: React.ReactNode;
}) {
  const route = routeFor(path);
  const crumbs = [{ name: "Home", path: "" }, ...(parent ? [parent] : []), { name: crumb, path }];
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <BreadcrumbJsonLd items={crumbs.map((c) => ({ name: c.name, url: `${SITE}${c.path}` }))} />
      {article && (
        <ArticleJsonLd
          headline={title}
          description={description}
          url={`${SITE}${path}`}
          datePublished={route.published}
          dateModified={route.updated}
        />
      )}
      {parent ? (
        <p className="eyebrow text-gold-400">
          <Link href={parent.path}>{parent.name}</Link>
        </p>
      ) : (
        eyebrow && <p className="eyebrow text-gold-400">{eyebrow}</p>
      )}
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{title}</h1>
      <p className="mt-5 max-w-3xl font-body text-lg leading-relaxed text-ink-2">{answer}</p>
      {article && (
        <p className="mt-4 font-body text-sm text-ink-3">
          By Offramp. Published {longDate(route.published)}.
          {route.updated !== route.published && ` Updated ${longDate(route.updated)}.`}
        </p>
      )}
      {children}
      {faqs && faqs.length > 0 && <FaqBlock items={faqs} title={faqTitle} />}
      {sources && <Sources items={sources} />}
      {next && <PersonNext title={nextTitle} />}
      {related && <Related links={related} />}
    </div>
  );
}
