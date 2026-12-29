"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AskChat } from "./AskChat";

/*
  Ask Offramp — Phase A client flow.
  Add pieces → live provisional ranges (POST /api/ask/estimate, debounced)
  → email the breakdown (POST /api/ask/lead) → three next steps.
  Photos are client-side previews ONLY in Phase A — nothing uploads.
*/

const KINDS = [
  { value: "ring", label: "Ring" },
  { value: "chain", label: "Chain" },
  { value: "coin", label: "Coin" },
  { value: "bracelet", label: "Bracelet" },
  { value: "dental", label: "Dental gold" },
  { value: "other", label: "Something else" },
] as const;

const KARATS = [
  { value: "10k", label: "10k" },
  { value: "14k", label: "14k" },
  { value: "18k", label: "18k" },
  { value: "22k", label: "22k" },
  { value: "24k", label: "24k" },
  { value: "not-sure", label: "Not sure" },
] as const;

const WEIGHT_HINTS: Record<string, string> = {
  ring: "A typical ring runs 2–8 g; wedding bands 3–6 g.",
  chain: "A typical chain runs 8–30 g; heavy ones reach 50 g.",
  coin: "Common gold coins run 8–34 g; a 1 oz coin is 31.1 g.",
  bracelet: "A typical bracelet runs 8–25 g.",
  dental: "A single crown runs 2–6 g.",
  other: "Small pieces usually run 3–15 g.",
};

const GRAMS_PER_OZ = 31.1035;
const PROVISIONAL_NOTE =
  "provisional — your final price comes from the recorded assay.";
const CONSENT_COPY =
  "Email me this breakdown — and occasional market notes when gold moves";

interface Piece {
  key: number;
  kind: string;
  karat: string;
  weight: string; // user-entered, in the current unit
  unit: "g" | "oz";
  notSureWeight: boolean;
  photoUrl: string | null; // object URL, local preview only
  photoName: string | null;
  photoB64: string | null; // the ~1024px downscale — uploaded ONLY after save
  aiPending: boolean;
  aiNote: string | null; // what the vision read found, for the seller to confirm
}

/** Downscale a photo client-side so the vision call stays cheap and fast. */
async function toVisionPayload(file: File): Promise<{ b64: string; mediaType: string } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    return { b64: dataUrl.split(",")[1], mediaType: "image/jpeg" };
  } catch {
    return null; // e.g. HEIC in a browser that can't decode it — photo stays a preview
  }
}

interface ItemRange {
  low: number;
  high: number;
  gramsAssumed: { low: number; high: number } | null;
}

interface EstimateResponse {
  sessionId: string | null;
  spot: number;
  spotAsOf: string;
  items: ItemRange[];
  total: { low: number; high: number };
}

const usd = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

function gramsOf(p: Piece): number | null {
  if (p.notSureWeight) return null;
  const v = parseFloat(p.weight);
  if (isNaN(v) || v <= 0) return null;
  return p.unit === "oz" ? v * GRAMS_PER_OZ : v;
}

let pieceKey = 1;
const newPiece = (): Piece => ({
  key: pieceKey++,
  kind: "ring",
  karat: "14k",
  weight: "",
  unit: "g",
  notSureWeight: false,
  photoUrl: null,
  photoName: null,
  photoB64: null,
  aiPending: false,
  aiNote: null,
});

export function AskClient({ embed = false, brand = "offramp" }: { embed?: boolean; brand?: string }) {
  const [pieces, setPieces] = useState<Piece[]>(() => [newPiece()]);
  const [estimate, setEstimate] = useState<EstimateResponse | null>(null);
  const [estimating, setEstimating] = useState(false);
  const sessionIdRef = useRef<string | null>(null);

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Two-door entry: photo-first or details-first. The builder stays mounted
  // (hidden) so the photo door can open the first piece's file picker
  // synchronously inside the click gesture.
  const [entry, setEntry] = useState<"photo" | "manual" | null>(null);
  const startWithPhotos = useCallback(() => {
    setEntry("photo");
    document.getElementById("ask-photo-first")?.click();
  }, []);

  const apiItems = useMemo(
    () =>
      pieces.map((p) => ({
        kind: p.kind,
        karat: p.karat,
        grams: gramsOf(p),
      })),
    [pieces]
  );

  // Debounced live estimate
  useEffect(() => {
    if (apiItems.length === 0) {
      setEstimate(null);
      return;
    }
    const t = setTimeout(async () => {
      setEstimating(true);
      try {
        const res = await fetch(`/api/ask/estimate?brand=${encodeURIComponent(brand)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: apiItems,
            sessionId: sessionIdRef.current ?? undefined,
            brand,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as EstimateResponse;
          if (data.sessionId) sessionIdRef.current = data.sessionId;
          setEstimate(data);
        }
      } catch {
        // leave the previous estimate on screen
      } finally {
        setEstimating(false);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [apiItems, brand]);

  const update = useCallback((key: number, patch: Partial<Piece>) => {
    setPieces((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  }, []);

  const removePiece = useCallback((key: number) => {
    setPieces((prev) => {
      const gone = prev.find((p) => p.key === key);
      if (gone?.photoUrl) URL.revokeObjectURL(gone.photoUrl);
      return prev.filter((p) => p.key !== key);
    });
  }, []);

  const attachPhoto = useCallback(
    (key: number, file: File | null) => {
      if (!file) return;
      const url = URL.createObjectURL(file);
      setPieces((prev) =>
        prev.map((p) => {
          if (p.key !== key) return p;
          if (p.photoUrl) URL.revokeObjectURL(p.photoUrl);
          return {
            ...p,
            photoUrl: url,
            photoName: file.name,
            photoB64: null,
            aiPending: true,
            aiNote: null,
          };
        })
      );

      // Vision read: pre-fill kind/karat from the hallmark; seller confirms.
      (async () => {
        const payload = await toVisionPayload(file);
        if (!payload) {
          setPieces((prev) => prev.map((p) => (p.key === key ? { ...p, aiPending: false } : p)));
          return;
        }
        // Keep the downscale so the photo can persist AFTER the save moment
        // (FLOW-SPEC step 4 — nothing uploads before the email step).
        setPieces((prev) =>
          prev.map((p) => (p.key === key ? { ...p, photoB64: payload.b64 } : p))
        );
        try {
          const res = await fetch("/api/ask/vision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageBase64: payload.b64,
              mediaType: payload.mediaType,
              sessionId: sessionIdRef.current ?? undefined,
            }),
          });
          if (!res.ok) {
            // 501 = vision not enabled yet; anything else = keep photo as preview
            setPieces((prev) => prev.map((p) => (p.key === key ? { ...p, aiPending: false } : p)));
            return;
          }
          const { read } = (await res.json()) as {
            read: {
              kindGuess: string | null;
              karatStamp: string | null;
              karat: string | null;
              weightHintGrams: { low: number; high: number } | null;
              looksGold: boolean;
              confidence: number;
              note: string | null;
            };
          };
          setPieces((prev) =>
            prev.map((p) => {
              if (p.key !== key) return p;
              const bits: string[] = [];
              if (read.karatStamp) bits.push(`${read.karatStamp} stamp`);
              else if (read.karat) bits.push(read.karat);
              if (read.kindGuess) bits.push(read.kindGuess);
              if (read.note) bits.push(read.note);
              const aiNote =
                bits.length > 0
                  ? `Read from your photo: ${bits.join(" · ")} — confirm below.`
                  : read.looksGold
                    ? "We couldn't read a stamp in this photo — details below are yours to set."
                    : "We couldn't confirm gold from this photo — worth checking for a stamp (14K, 585, 750).";
              return {
                ...p,
                aiPending: false,
                aiNote,
                kind: read.kindGuess ?? p.kind,
                karat: read.karat ?? p.karat,
              };
            })
          );
        } catch {
          setPieces((prev) => prev.map((p) => (p.key === key ? { ...p, aiPending: false } : p)));
        }
      })();
    },
    []
  );

  const submitLead = useCallback(async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/ask/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          consentMarketing: consent,
          sessionId: sessionIdRef.current,
          items: apiItems,
          brand,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        leadId?: string;
        itemIds?: (string | null)[];
      };
      if (res.ok && data.success) {
        setSaved(true);
        // Hand the email to /ledger for prefill (never in the URL).
        try {
          sessionStorage.setItem("ask-ledger-email", email.trim().toLowerCase());
        } catch {
          /* private mode */
        }
        // Lets /ledger see that this browser made the save (see LedgerClient).
        try {
          if (sessionIdRef.current) localStorage.setItem("offramp-ledger-session", sessionIdRef.current);
        } catch {
          /* private mode */
        }
        // NOW the photos may persist (FLOW-SPEC step 4: after the save,
        // never before). Same downscaled jpeg the vision read used; the
        // bucket is private, display is signed-URL only. Fire-and-forget.
        if (data.leadId && data.itemIds && sessionIdRef.current) {
          pieces.forEach((p, i) => {
            const itemId = data.itemIds?.[i];
            if (!p.photoB64 || !itemId) return;
            void fetch("/api/ask/photo", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                leadId: data.leadId,
                sessionId: sessionIdRef.current,
                itemId,
                imageBase64: p.photoB64,
              }),
            }).catch(() => {});
          });
        }
      } else {
        setSubmitError(data.error ?? "Something went wrong — try again.");
      }
    } catch {
      setSubmitError("Something went wrong — try again.");
    } finally {
      setSubmitting(false);
    }
  }, [email, consent, apiItems, brand, pieces]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const canSubmit = emailValid && consent && !submitting && pieces.length > 0;

  const closeEmbed = useCallback(() => {
    window.parent?.postMessage({ type: "ask-offramp:close" }, "*");
  }, []);

  // In the widget iframe, keystrokes land here rather than on the host
  // page — forward Escape so the modal closes from inside too.
  useEffect(() => {
    if (!embed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEmbed();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [embed, closeEmbed]);

  const ctaTarget = embed ? "_blank" : undefined;

  return (
    <div>
      {embed && (
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="label-maison text-gold-400">Ask Offramp</p>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
              What is your gold worth?
            </h1>
            <p className="mt-2 font-body text-sm leading-relaxed text-ink-2">
              Provisional ranges at today&apos;s spot — the final price comes
              from a recorded assay.
            </p>
          </div>
          <button
            type="button"
            onClick={closeEmbed}
            aria-label="Close"
            className="rounded-full border border-line px-3 py-1.5 font-body text-sm text-ink-2 hover:border-ink hover:text-ink"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Two-door entry ── */}
      {entry === null && (
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={startWithPhotos}
            className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-xl p-6 text-left"
          >
            <Image
              src="/photos/gold-ring-pendant-shadow.jpg"
              alt=""
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E2015] via-[#0E2015]/55 to-transparent" />
            <div className="relative">
              <p className="label-maison text-gold-brt">Fastest</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-panel-ink">
                Photograph it
              </h2>
              <p className="mt-1.5 max-w-xs font-body text-sm leading-relaxed text-panel-ink/80">
                Snap your pieces with your phone, confirm a couple of details,
                and we&apos;ll sharpen your range in the emailed breakdown.
              </p>
              <span className="mt-4 inline-block rounded-full bg-paper px-5 py-2.5 font-body text-sm font-semibold text-ink">
                Upload photos
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEntry("manual")}
            className="flex min-h-[260px] flex-col justify-end rounded-xl border border-line bg-raise p-6 text-left transition-colors hover:border-ink"
          >
            <p className="label-maison text-gold-400">No photos needed</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
              Enter the details
            </h2>
            <p className="mt-1.5 max-w-xs font-body text-sm leading-relaxed text-ink-2">
              Know the karat and roughly what it weighs? Type it in — your
              range appears in seconds. &ldquo;Not sure&rdquo; works too.
            </p>
            <span className="mt-4 inline-block self-start rounded-full border border-line-2 px-5 py-2.5 font-body text-sm font-semibold text-ink">
              Start typing
            </span>
          </button>
        </div>
      )}

      <div className={entry === null ? "hidden" : undefined}>
      {/* ── Add your pieces ── */}
      <div className="space-y-4">
        <p className="label-maison text-ink-3">Add your pieces</p>

        {pieces.map((p, i) => {
          const range = estimate?.items[i];
          return (
            <div key={p.key} className="rounded-xl border border-line bg-raise p-5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-body text-sm font-semibold text-ink">
                  Piece {i + 1}
                </p>
                {pieces.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePiece(p.key)}
                    className="font-body text-xs text-ink-3 underline underline-offset-2 hover:text-coral"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="font-body text-xs font-medium uppercase tracking-wide text-ink-3">
                    What is it?
                  </span>
                  <select
                    value={p.kind}
                    onChange={(e) => update(p.key, { kind: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-line-2 bg-white px-3 py-2.5 font-body text-sm text-ink focus:border-ink focus:outline-none"
                  >
                    {KINDS.map((k) => (
                      <option key={k.value} value={k.value}>{k.label}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-body text-xs font-medium uppercase tracking-wide text-ink-3">
                    Karat
                  </span>
                  <select
                    value={p.karat}
                    onChange={(e) => update(p.key, { karat: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-line-2 bg-white px-3 py-2.5 font-body text-sm text-ink focus:border-ink focus:outline-none"
                  >
                    {KARATS.map((k) => (
                      <option key={k.value} value={k.value}>{k.label}</option>
                    ))}
                  </select>
                </label>

                <div>
                  <span className="font-body text-xs font-medium uppercase tracking-wide text-ink-3">
                    Weight
                  </span>
                  <div className="mt-1.5 flex">
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.1"
                      placeholder={p.notSureWeight ? "—" : "0.0"}
                      disabled={p.notSureWeight}
                      value={p.notSureWeight ? "" : p.weight}
                      onChange={(e) => update(p.key, { weight: e.target.value })}
                      aria-label={`Weight in ${p.unit === "g" ? "grams" : "troy ounces"}`}
                      className="w-full rounded-l-lg border border-line-2 bg-white px-3 py-2.5 font-mono text-sm text-ink focus:border-ink focus:outline-none disabled:bg-raise disabled:text-ink-3"
                    />
                    <button
                      type="button"
                      onClick={() => update(p.key, { unit: p.unit === "g" ? "oz" : "g" })}
                      disabled={p.notSureWeight}
                      aria-label="Toggle weight unit"
                      className="rounded-r-lg border border-l-0 border-line-2 bg-white px-3 font-mono text-xs text-ink-2 hover:text-ink disabled:text-ink-3"
                    >
                      {p.unit === "g" ? "g" : "oz t"}
                    </button>
                  </div>
                  <label className="mt-2 flex items-center gap-2 font-body text-xs text-ink-2">
                    <input
                      type="checkbox"
                      checked={p.notSureWeight}
                      onChange={(e) => update(p.key, { notSureWeight: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#122717]"
                    />
                    Not sure
                  </label>
                </div>
              </div>

              {p.notSureWeight && (
                <p className="mt-3 font-body text-xs leading-relaxed text-ink-2">
                  No scale needed — {WEIGHT_HINTS[p.kind]} We&apos;ll price the
                  typical range.
                </p>
              )}

              {/* Photo — local preview only in Phase A */}
              <div className="mt-4 flex items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line-2 px-4 py-2 font-body text-xs font-medium text-ink hover:border-ink">
                  <input
                    type="file"
                    accept="image/*"
                    id={i === 0 ? "ask-photo-first" : undefined}
                    className="sr-only"
                    onChange={(e) => attachPhoto(p.key, e.target.files?.[0] ?? null)}
                  />
                  {p.photoUrl ? "Change photo" : "Add a photo (optional)"}
                </label>
                {p.photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.photoUrl}
                    alt={`Preview of ${p.photoName ?? "your piece"}`}
                    className="h-12 w-12 rounded-lg border border-line object-cover"
                  />
                )}
                <p className="font-body text-xs leading-snug text-ink-3">
                  {p.aiPending
                    ? "Reading your photo…"
                    : "Photos help our team refine your range — kept private."}
                </p>
              </div>

              {p.aiNote && (
                <p className="mt-2 font-body text-xs leading-relaxed text-teal">
                  {p.aiNote}
                </p>
              )}

              {/* Per-piece provisional range */}
              <div className="mt-4 border-t border-line pt-3">
                {range ? (
                  <p className="font-body text-sm text-ink-2">
                    <span className="font-mono text-base text-ink">
                      ${usd(range.low)} – ${usd(range.high)}
                    </span>
                    {range.gramsAssumed && (
                      <span className="ml-2 font-mono text-xs text-ink-3">
                        at {range.gramsAssumed.low}–{range.gramsAssumed.high} g typical
                      </span>
                    )}
                    <span className="mt-1 block font-body text-xs text-ink-3">
                      {PROVISIONAL_NOTE}
                    </span>
                  </p>
                ) : (
                  <p className="font-body text-xs text-ink-3">
                    {estimating ? "Pricing at today's spot…" : "Range appears as you describe the piece."}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setPieces((prev) => [...prev, newPiece()])}
          className="rounded-full border border-line-2 px-6 py-3 font-body text-sm font-semibold text-ink hover:border-ink"
        >
          + Add another piece
        </button>
      </div>

      {/* ── Running total — the page's one dark moment ── */}
      <div className="mt-8 rounded-xl bg-panel p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-wider text-panel-mut">
            Provisional total · {pieces.length} piece{pieces.length === 1 ? "" : "s"}
          </p>
          {estimate && (
            <p className="font-mono text-xs text-panel-mut">
              XAU <span className="text-ember-brt">${usd(estimate.spot)}</span>/oz
            </p>
          )}
        </div>
        <p className="mt-2 font-mono text-3xl text-panel-ink sm:text-4xl">
          {estimate ? (
            <>
              <span className="text-ember-brt">${usd(estimate.total.low)}</span>
              <span className="text-panel-mut"> – </span>
              <span className="text-ember-brt">${usd(estimate.total.high)}</span>
            </>
          ) : (
            <span className="text-panel-mut">$ — </span>
          )}
        </p>
        <p className="mt-2 font-body text-xs text-panel-mut">
          {PROVISIONAL_NOTE.charAt(0).toUpperCase() + PROVISIONAL_NOTE.slice(1)}
        </p>
      </div>

      {/* ── Completion: email the breakdown ── */}
      <div className="mt-8 rounded-xl border border-line bg-raise p-6">
        {saved ? (
          <div>
            <p className="label-maison text-gold-400">Saved</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
              Your breakdown is saved
            </h2>
            <p className="mt-2 max-w-xl font-body text-sm leading-relaxed text-ink-2">
              We&apos;ll email it to {email}. When you&apos;re ready, the next
              step is whichever of these fits:
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={
                  sessionIdRef.current
                    ? `/ledger?session=${encodeURIComponent(sessionIdRef.current)}`
                    : "/ledger"
                }
                target={ctaTarget}
                className="rounded-full bg-ink px-6 py-3 font-body text-sm font-semibold text-paper hover:opacity-90"
              >
                Save these to your ledger
              </Link>
              <Link
                href="/get-kit"
                target={ctaTarget}
                className="rounded-full border border-line-2 px-6 py-3 font-body text-sm font-semibold text-ink hover:border-ink"
              >
                Get a free insured kit
              </Link>
              <Link
                href="/consult"
                target={ctaTarget}
                className="rounded-full border border-line-2 px-6 py-3 font-body text-sm font-semibold text-ink hover:border-ink"
              >
                Book a consultation
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Keep this breakdown
            </h2>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address"
                className="w-full rounded-lg border border-line-2 bg-white px-4 py-3 font-body text-sm text-ink focus:border-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={submitLead}
                disabled={!canSubmit}
                className="shrink-0 rounded-full bg-ink px-7 py-3 font-body text-sm font-semibold text-paper hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? "Sending…" : "Send my breakdown"}
              </button>
            </div>
            <label className="mt-3 flex items-start gap-2.5 font-body text-sm leading-relaxed text-ink-2">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#122717]"
              />
              {CONSENT_COPY}
            </label>
            {submitError && (
              <p className="mt-3 font-body text-sm text-coral">{submitError}</p>
            )}
          </div>
        )}
      </div>
      </div>

      {/* ── Learn skill: grounded Q&A below the valuation flow ── */}
      <AskChat brand={brand} />
    </div>
  );
}
