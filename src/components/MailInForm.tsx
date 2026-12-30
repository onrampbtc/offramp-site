"use client";

import { useState } from "react";
import { BUYING_OPEN, HOURS, PHONE_DISPLAY, TEL_HREF } from "@/lib/business";

/*
  The mail-in form. While buying is off it is a waiting list and asks only
  what a person needs to reply. When buying opens it also asks for the
  address. The server decides which one it is (src/app/api/kit-request), so
  changing this page can't create an order.
*/

const GOLD_TYPES = [
  "Jewelry (rings, chains, bracelets)",
  "Gold coins",
  "Bars",
  "Dental gold",
  "Scrap or broken pieces",
  "A mix, or not sure",
];

const EMPTY = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  zip: "",
  goldType: "",
  estimatedWeight: "",
  notes: "",
  company: "",
};
type Field = keyof typeof EMPTY;

const input =
  "w-full rounded-lg border border-line-2 bg-paper px-4 py-3 font-body text-base text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";
const label = "mb-1.5 block font-body text-sm font-semibold text-ink";

export function MailInForm() {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/kit-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || `That didn't go through. Call or text ${PHONE_DISPLAY}.`);
      setStatus("sent");
      setForm(EMPTY);
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : `That didn't go through. Call or text ${PHONE_DISPLAY}.`);
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-xl border border-line bg-raise p-7" role="status">
        <h2 className="font-display text-2xl font-semibold text-ink">
          {BUYING_OPEN ? "Thanks. We have your request." : "You're on the waiting list."}
        </h2>
        <p className="mt-2 max-w-xl font-body text-base leading-relaxed text-ink-2">
          {BUYING_OPEN
            ? "A person will write back to confirm your address before anything ships."
            : "A person will read what you told us and reply. We'll write when mail-in opens. Please don't send any gold before then."}{" "}
          Our hours are {HOURS}. To talk, call or text{" "}
          <a href={TEL_HREF} className="link whitespace-nowrap">
            {PHONE_DISPLAY}
          </a>
          .
        </p>
      </div>
    );
  }

  const field = (
    k: Field,
    text: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
    wide = false
  ) => (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className={label}>{text}</span>
      <input className={input} name={k} value={form[k]} onChange={set(k)} {...props} />
    </label>
  );

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-raise p-6 sm:p-8" aria-labelledby="mailin-h">
      <h2 id="mailin-h" className="font-display text-2xl font-semibold text-ink">
        Tell us what you have
      </h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {field("firstName", "First name", { required: true, autoComplete: "given-name", maxLength: 60 })}
        {field("lastName", BUYING_OPEN ? "Last name" : "Last name (optional)", {
          required: BUYING_OPEN,
          autoComplete: "family-name",
          maxLength: 60,
        })}
        {field("email", "Email", { required: true, type: "email", autoComplete: "email" })}
        {field("phone", "Phone (optional)", { type: "tel", autoComplete: "tel" })}
        {BUYING_OPEN && (
          <>
            {field("address", "Street address", { required: true, autoComplete: "street-address", maxLength: 160 }, true)}
            {field("city", "City", { required: true, autoComplete: "address-level2", maxLength: 80 })}
            {field("state", "State", { required: true, autoComplete: "address-level1", maxLength: 20 })}
            {field("zip", "ZIP", { required: true, inputMode: "numeric", autoComplete: "postal-code", maxLength: 10 })}
          </>
        )}
        <label className="block">
          <span className={label}>What do you have?</span>
          <select className={input} name="goldType" value={form.goldType} onChange={set("goldType")}>
            <option value="">Choose one (optional)</option>
            {GOLD_TYPES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        {field("estimatedWeight", "Rough weight, if you know it", { placeholder: "About 20 grams", maxLength: 60 })}
      </div>
      <label className="mt-4 block">
        <span className={label}>Anything else we should know?</span>
        <textarea
          className={`${input} min-h-[110px]`}
          name="notes"
          value={form.notes}
          onChange={set("notes")}
          maxLength={1500}
          placeholder="My mother's 14K chain, two rings and a broken bracelet."
        />
      </label>

      {/* Honeypot: hidden from people, tempting to bots. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Company
          <input tabIndex={-1} autoComplete="off" value={form.company} onChange={set("company")} />
        </label>
      </div>

      {error && (
        <p className="mt-4 font-body text-sm text-coral" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={status === "sending"} className="btn btn-primary mt-6 disabled:opacity-50">
        {status === "sending" ? "Sending…" : BUYING_OPEN ? "Send my request" : "Join the waiting list"}
      </button>
    </form>
  );
}
