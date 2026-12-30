import Link from "next/link";
import { HOURS, OFFICE_LINE, PHONE_DISPLAY, TEL_HREF } from "@/lib/business";

const ROW = "grid gap-x-4 gap-y-0.5 border-b border-line py-3.5 sm:grid-cols-[150px_1fr]";
const TERM = "font-medium text-ink";

/*
  Who the visitor is dealing with, as plain rows: a first name, the office,
  the phone and the email. Only facts the site already states elsewhere.
  No reviews, ratings or counts, and nothing about licensing.
*/
export function WhoRows() {
  return (
    <dl className="self-start border-t border-ink font-body text-base text-gray-700">
      <div className={ROW}>
        <dt className={TERM}>Owner</dt>
        <dd>
          Michael. You can{" "}
          <Link href="/consult" className="link">
            book a free 15 minute call
          </Link>{" "}
          with the owner.
        </dd>
      </div>
      <div className={ROW}>
        <dt className={TERM}>Office</dt>
        <dd>{OFFICE_LINE}</dd>
      </div>
      <div className={ROW}>
        <dt className={TERM}>Phone</dt>
        <dd>
          <a href={TEL_HREF} className="link whitespace-nowrap">
            {PHONE_DISPLAY}
          </a>
          . Call or text, {HOURS}.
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
