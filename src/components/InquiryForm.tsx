"use client";

import { useRef, useState } from "react";
import { REASON_CHOICES } from "@/lib/reasons";

/*
  "Send us a photo or a note" — the human door. A seller writes what they
  have, optionally attaches up to 4 photos, and a person replies with an
  honest range. Photos are downscaled to ~1280px JPEG in the browser so
  phone pictures upload fast and stay under the function body limit.
*/

const MAX_PHOTOS = 4;
const MAX_EDGE = 1280;

async function toJpegBase64(file: File): Promise<string | null> {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

export function InquiryForm({
  page,
  compact = false,
  heading = "Send us a photo or a note",
  subheading = "Tell us what you have. A person, not a bot, looks at it and replies with an honest range, usually within one business day. No account, no obligation.",
}: {
  page?: string;
  compact?: boolean;
  heading?: string;
  subheading?: string;
}) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", zip: "", note: "", company: "" });
  const [reason, setReason] = useState("");
  const [photos, setPhotos] = useState<{ name: string; data: string }[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const picked = Array.from(files).slice(0, room);
    const converted: { name: string; data: string }[] = [];
    for (const f of picked) {
      const data = await toJpegBase64(f);
      if (data) converted.push({ name: f.name, data });
    }
    if (converted.length < picked.length) setError("One photo couldn't be read. Try a JPEG or a screenshot of it.");
    setPhotos((p) => [...p, ...converted].slice(0, MAX_PHOTOS));
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, reason, photos: photos.map((p) => p.data), page }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setStatus("sent");
      setForm({ name: "", email: "", phone: "", zip: "", note: "", company: "" });
      setPhotos([]);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Call or text (512) 983-5997.");
    }
  }

  const input =
    "w-full rounded-lg border border-line-2 bg-paper px-4 py-3 font-body text-base text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none";

  if (status === "sent") {
    return (
      <div className="rounded-xl border border-line bg-raise p-7">
        <p className="label-maison text-gold-400">Received</p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-ink">Thanks. We&apos;ll take a look.</h3>
        <p className="mt-2 max-w-xl font-body text-sm leading-relaxed text-ink-2">
          You&apos;ll hear back within one business day at the email you gave us. Prefer to talk? Call or text{" "}
          <a href="tel:+15129835997" className="font-mono text-ink underline decoration-line-2 underline-offset-4">(512) 983-5997</a>.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="mt-5 font-body text-sm font-medium text-gold-400 underline decoration-line-2 underline-offset-4 hover:text-ink">
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-raise p-6 sm:p-8" aria-labelledby="inquiry-heading">
      <h3 id="inquiry-heading" className="font-display text-2xl font-semibold text-ink">{heading}</h3>
      {!compact && <p className="mt-2 max-w-xl font-body text-sm leading-relaxed text-ink-2">{subheading}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block font-body text-sm text-ink-2">Your name</span>
          <input id="inq-name" className={input} value={form.name} onChange={set("name")} autoComplete="name" placeholder="Jane" maxLength={80} />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-body text-sm text-ink-2">Email, so we can reply</span>
          <input id="inq-email" className={input} type="email" required value={form.email} onChange={set("email")} autoComplete="email" placeholder="jane@email.com" />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-body text-sm text-ink-2">Phone (optional)</span>
          <input id="inq-phone" className={input} type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="512 555 0100" />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-body text-sm text-ink-2">ZIP (optional)</span>
          <input id="inq-zip" className={input} inputMode="numeric" value={form.zip} onChange={set("zip")} autoComplete="postal-code" placeholder="78701" maxLength={10} />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block font-body text-sm text-ink-2">What can we help with?</span>
        <select id="inq-reason" className={input} value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="">Choose one (optional)</option>
          {REASON_CHOICES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </label>

      <label className="mt-4 block">
        <span className="mb-1.5 block font-body text-sm text-ink-2">What do you have?</span>
        <textarea
          id="inq-note"
          className={`${input} min-h-[110px]`}
          value={form.note}
          onChange={set("note")}
          maxLength={2000}
          placeholder="My grandmother's 14k chain and two rings, maybe 20 grams total. One ring has a stone."
        />
      </label>

      {/* Honeypot: hidden from people, tempting to bots. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Company
          <input tabIndex={-1} autoComplete="off" value={form.company} onChange={set("company")} />
        </label>
      </div>

      <div className="mt-4">
        <span className="mb-1.5 block font-body text-sm text-ink-2">Photos (optional, up to {MAX_PHOTOS}). A hallmark close-up helps most.</span>
        <div className="flex flex-wrap items-center gap-3">
          {photos.map((p, i) => (
            <div key={i} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.data} alt={`Photo ${i + 1}`} className="h-20 w-20 rounded-lg border border-line object-cover" />
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
                className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-ink font-body text-xs text-paper"
              >
                ×
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="flex h-20 cursor-pointer items-center justify-center rounded-lg border border-dashed border-line-2 px-4 font-body text-sm text-ink-2 hover:border-ink">
              Add photos
              <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
            </label>
          )}
        </div>
      </div>

      {error && <p className="mt-4 font-body text-sm text-coral" role="alert">{error}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status === "sending"}
          className="rounded-full bg-ink px-7 py-3.5 font-body text-sm font-semibold text-paper transition-transform hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
        >
          {status === "sending" ? "Sending…" : "Send to a person"}
        </button>
        <span className="font-body text-xs text-ink-3">
          Or call or text <a href="tel:+15129835997" className="font-mono text-ink-2">(512) 983-5997</a>
        </span>
      </div>
    </form>
  );
}
