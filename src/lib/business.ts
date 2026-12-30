/*
  What the business can promise today. Every page reads these, so a promise
  comes down (or goes back up) in one place.

  BUYING_OPEN        off until the owner confirms Texas registration. While it
                     is off: no kit orders, no offer acceptances, and no copy
                     that promises a kit, insurance, a price lock, a payout
                     share, a payout time or a payment method.
  REGISTRATION_LINE  the exact registration wording the owner has confirmed.
                     Empty means the site says nothing about registration.
*/
export const BUYING_OPEN = process.env.NEXT_PUBLIC_BUYING_OPEN === "1";
export const REGISTRATION_LINE = process.env.NEXT_PUBLIC_REGISTRATION_LINE ?? "";

/** What we call ourselves. "Gold buyer" only while we are buying. */
export const TRADE = BUYING_OPEN ? "gold buyer" : "gold company";

export const PHONE_DISPLAY = "(512) 983-5997";
export const PHONE_E164 = process.env.NEXT_PUBLIC_PHONE ?? "+15129835997";
export const TEL_HREF = `tel:${PHONE_E164}`;
export const EMAIL_ADDRESS = "hello@offrampgold.com";
export const HOURS = "Monday to Friday, 9 to 5 Central";
export const HOURS_SHORT = "Mon–Fri, 9–5 Central";
export const OFFICE_LINE = "500 W 2nd St Ste 1900, Austin, TX 78701. By appointment.";
