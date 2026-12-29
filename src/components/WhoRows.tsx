import Link from "next/link";

const PHONE_DISPLAY = "(512) 983-5997";
const PHONE_HREF = `tel:${process.env.NEXT_PUBLIC_PHONE ?? "+15129835997"}`;

const ROW = "grid gap-x-4 gap-y-0.5 border-b border-line py-3.5 sm:grid-cols-[150px_1fr]";
const TERM = "font-semibold text-brand-950";

/*
  Who the visitor is dealing with, as plain rows: a first name, the office,
  the phone and the email. Only facts the site already states elsewhere.
  No reviews, ratings or counts, and nothing about licensing.
*/
export function WhoRows() {
  return (
    <dl className="self-start border-t-[1.5px] border-brand-950 font-body text-base text-gray-700">
      <div className={ROW}>
        <dt className={TERM}>Owner</dt>
        <dd>
          Michael. You can{" "}
          <Link href="/consult" className="link">
            book a free 15 minute call
          </Link>{" "}
          with him.
        </dd>
      </div>
      <div className={ROW}>
        <dt className={TERM}>Office</dt>
        <dd>500 W 2nd St Ste 1900, Austin, TX 78701. By appointment.</dd>
      </div>
      <div className={ROW}>
        <dt className={TERM}>Phone</dt>
        <dd>
          <a href={PHONE_HREF} className="link whitespace-nowrap">
            {PHONE_DISPLAY}
          </a>
          . Call or text, Monday to Friday, 9 to 5 Central.
        </dd>
      </div>
      <div className={ROW}>
        <dt className={TERM}>Email</dt>
        <dd>
          <a href="mailto:hello@offrampgold.com" className="link">
            hello@offrampgold.com
          </a>
        </dd>
      </div>
    </dl>
  );
}
