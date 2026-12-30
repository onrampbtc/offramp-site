"use client";
/* eslint-disable react-hooks/preserve-manual-memoization -- advice for the React Compiler, which this project does not run */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { readIntent, type ChatPiece } from "@/lib/ask/intent";
import { HOURS, HOURS_SHORT, TRADE } from "@/lib/business";
import { REASON_CHOICES } from "@/lib/reasons";
import { setContext, track } from "@/lib/analytics";

/*
  The Offramp panel: "Talk with a live person", with the tools beside it.

  The person side (left on a desktop, on top on a phone) is always there:
  text, call, a note, a booked call. The tool side has three tabs:
    value   karat and weight (or a photo of the stamp) -> gold content today
    offer   an offer you already have -> what share of the gold content it is
    ask     a chat. A message with a karat and a weight becomes an estimate, one
            with a dollar offer becomes an offer check, a request for a person
            becomes the person options (src/lib/ask/intent.ts, in code), and
            everything else is answered by AI from the published guides.
  and four steps that follow from them: result, contact, book, save.

  Every dollar figure comes from /api/ask/estimate (code, daily gold price).
  The model only reads a stamp from a photo or answers from the guides, and the
  panel says so wherever it does. Nothing is asked for before a number is
  shown. Records stay in Offramp's own database, tagged with site and page.

  Three rules from the Dec 28 review, kept on purpose:
    - Start blank. No karat is assumed, and a weight is never guessed: with
      no weight the panel gives a per-gram value, not a total.
    - A plated or gold-filled mark (14K GP, 1/20 GF) is never priced.
    - The panel reports numbers. It doesn't call an offer fair or unfair.

  And three from the Dec 29 re-tests:
    - The estimate form and the offer form never share inputs.
    - Saved pieces are not rewritten until restoring them has settled, and
      Start over makes every response still on its way back stale.
    - After a plated read, a karat is only accepted with the person's own
      confirmation of what the stamp says.
*/

export type PanelView = "home" | "value" | "result" | "offer" | "ask" | "contact" | "book" | "save";
type Brand = "offramp" | "goldbuyer" | "goldvsbitcoin";

const PHONE = "(512) 983-5997";
const PHONE_E164 = "+15129835997";
const OFFICE = "Office: 500 W 2nd St, Suite 1900, Austin, Texas. By appointment.";

const KARATS = [
  ["10k", "10K"], ["14k", "14K"], ["18k", "18K"], ["22k", "22K"], ["24k", "24K"], ["not-sure", "Not sure"],
] as const;
const KINDS = [
  ["ring", "Ring"], ["chain", "Chain"], ["bracelet", "Bracelet"], ["coin", "Coin"], ["dental", "Dental"], ["other", "Other"],
] as const;

type Tab = "value" | "offer" | "ask";
const TABS: Record<Tab, string> = { value: "Estimate", offer: "Check an offer", ask: "Ask AI" };
/** The small label over each step. */
const STEP_LABEL: Record<PanelView, string> = {
  home: "", value: "Gold estimate", result: "Gold estimate", offer: "Check an offer", ask: "Ask AI",
  contact: "Send a note", book: "Book a call", save: "Gold Ledger",
};
const COPY: Record<Brand, { first: Tab; order: Tab[]; owner: string }> = {
  offramp: { first: "value", order: ["value", "offer", "ask"], owner: `Offramp, a ${TRADE} in Austin, Texas` },
  goldbuyer: { first: "offer", order: ["offer", "value", "ask"], owner: `You’ll reach Offramp, the Austin ${TRADE} that owns Gold Buyer` },
  goldvsbitcoin: { first: "ask", order: ["ask", "value", "offer"], owner: `You’ll reach Offramp, the Austin ${TRADE} that owns Gold vs Bitcoin` },
};
/** Numbers stamped instead of a karat, and the karat each one is priced as. */
const OTHER_MARKS = [["417", "10k"], ["585", "14k"], ["750", "18k"], ["916", "22k"], ["999", "24k"]] as const;

interface Piece {
  kind: string;
  karat: string;
  grams: number | null;
  photoB64: string | null;
}
interface Range { low: number; high: number }
interface Estimate {
  sessionId: string | null;
  spot: number;
  spotAsOf: string;
  items: { low: number; high: number; melt: Range; gramsAssumed: Range | null }[];
  total: Range;
  meltTotal: Range;
}
/** One turn of the chat. "sum" turns were worked out in code; "ai" turns came from the model. */
interface Exchange {
  q: string;
  a: string;
  by: "ai" | "sum" | "note";
  sources?: { title: string; url: string }[];
  status?: "answered" | "refused" | "resting";
  pieces?: Piece[];
  person?: boolean;
  chips?: { label: string; say: string }[];
}

const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const usd2 = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const perGram = (r: Range) => (r.low.toFixed(2) === r.high.toFixed(2) ? usd2(r.low) : `${usd2(r.low)} to ${usd2(r.high)}`);
const span = (r: Range) => (Math.round(r.low) === Math.round(r.high) ? usd2(r.low) : `${usd(r.low)} to ${usd(r.high)}`);
const label = (list: readonly (readonly [string, string])[], v: string) => list.find((x) => x[0] === v)?.[1] ?? v;
// Shops quote pennyweight and troy ounces as often as grams. Convert in code.
const UNITS = [
  ["g", "grams", 1],
  ["dwt", "dwt", 1.55517384],
  ["ozt", "troy oz", 31.1034768],
] as const;
const toGrams = (value: string, unit: string) => {
  const n = parseFloat(value);
  const k = UNITS.find((u) => u[0] === unit)?.[2] ?? 1;
  return n > 0 ? Math.round(n * k * 1000) / 1000 : 0;
};
const STORE = "offramp-panel-pieces";
const SELLER_STARTERS = ["How do I find the karat stamp?", "What does 585 mean on jewelry?", "How much do pawn shops pay for gold?"];
const EXAMPLE = "My chain is 14K and weighs 22 grams";
const STARTERS: Record<Brand, string[]> = {
  offramp: SELLER_STARTERS,
  goldbuyer: SELLER_STARTERS,
  goldvsbitcoin: ["How is the gold price set?", "What is melt value?", "What is a karat?"],
};
/** The answer engine's own wording when the guides don't cover a question. */
const isRefusal = (answer: string) => /^\s*(our|the) published guides (don.t|do not) cover/i.test(answer);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function post<T>(path: string, body: unknown): Promise<{ ok: boolean; data: T | null }> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: null };
  }
}

/** The five karat tiles, with the ways out for number stamps, plated marks and "no idea". */
function StampPicker({
  value,
  onPick,
  mark,
  setMark,
  notSure = false,
  onPerson,
}: {
  value: string;
  onPick: (v: string) => void;
  mark: string;
  setMark: (m: string) => void;
  /** offer "Not sure" (an estimate can be a range, an offer check can't) */
  notSure?: boolean;
  onPerson: () => void;
}) {
  return (
    <>
      <div className="op-stamps" role="group" aria-label="Karat stamp">
        {KARATS.filter(([v]) => v !== "not-sure").map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => {
              if (mark === "plated") setMark("");
              onPick(v);
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="op-petite">
        <button type="button" aria-expanded={mark === "other"} onClick={() => setMark(mark === "other" ? "" : "other")}>Other marks</button>
        <button type="button" aria-expanded={mark === "plated"} onClick={() => { setMark(mark === "plated" ? "" : "plated"); if (mark !== "plated") onPick(""); }}>GP or GF</button>
        {notSure && <button type="button" aria-pressed={value === "not-sure"} onClick={() => { setMark(""); onPick(value === "not-sure" ? "" : "not-sure"); }}>Not sure</button>}
      </div>
      {mark === "other" && (
        <div className="op-more">
          <p>Some pieces carry a number instead of a karat. Pick the one you see.</p>
          <div className="op-stamps op-marks" role="group" aria-label="Number stamps">
            {OTHER_MARKS.map(([n, k]) => (
              <button key={n} type="button" aria-pressed={value === k} onClick={() => onPick(k)}>
                {n}
                <small>{k.toUpperCase()}</small>
              </button>
            ))}
          </div>
          <p>A different mark, such as 375, 9K or 21K? <button type="button" className="op-x2" onClick={onPerson}>Send it to a person</button></p>
        </div>
      )}
      {mark === "plated" && (
        <div className="op-more">
          <p>
            GP means gold plated and GF means gold filled: a layer of gold over another metal. The weight and karat don&apos;t give a gold value,
            so this tool won&apos;t price it.
          </p>
          <button type="button" className="op-go op-alt" onClick={onPerson}>Show it to a person</button>
        </div>
      )}
    </>
  );
}

/** Open the phone's own text app with a first line the person can edit before sending. */
const smsHref = (body: string) => `sms:${PHONE_E164}?&body=${encodeURIComponent(body)}`;

/** Downscale to a ~1024px JPEG in the browser so the photo read stays fast. */
async function toJpeg(file: File): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82).split(",")[1];
  } catch {
    return null; // e.g. a format this browser can't decode
  }
}

export interface Preset { karat?: string; mark?: string; photo?: boolean }

export function PanelClient({
  brand,
  page: firstPage,
  initialView,
  explicitView = false,
  preset,
  inline = false,
}: {
  brand: Brand;
  page: string;
  initialView: PanelView;
  explicitView?: boolean;
  /** what the visitor already picked on the page that opened this */
  preset?: Preset;
  /** part of a normal page (/ask) instead of covering the window */
  inline?: boolean;
}) {
  // The page the visitor is on. The launcher sends a new one when they move without a reload.
  const [page, setPage] = useState(firstPage);
  const [view, setViewRaw] = useState<PanelView>(initialView);
  // In the widget iframe (true) or opened directly as a page (false).
  const embedded = useSyncExternalStore(
    () => () => {},
    () => window.parent !== window,
    () => false
  );
  const session = useRef<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const offerBox = useRef<HTMLDivElement>(null);
  const photoSeq = useRef(0); // a newer photo makes an older read stale
  const epoch = useRef(0); // Start over makes every pending response stale
  const stack = useRef<PanelView[]>([]);
  const viewNow = useRef<PanelView>(initialView);
  const touched = useRef(false); // the person has done something since the panel loaded
  const karatFromPhoto = useRef(false);

  // The estimate form. It describes ONE piece and is cleared after each use.
  const [karat, setKarat] = useState(preset?.karat ?? "");
  // "other" shows the number marks, "plated" explains GP and GF.
  const [mark, setMark] = useState(preset?.mark ?? "");
  const [oMark, setOMark] = useState(""); // the same, in the offer check
  const [photoFirst, setPhotoFirst] = useState(Boolean(preset?.photo));
  const [kind, setKind] = useState("");
  const [grams, setGrams] = useState("");
  const [unit, setUnit] = useState("g");
  const [plated, setPlated] = useState(false);
  const [platedOk, setPlatedOk] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoB64, setPhotoB64] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState<string | null>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  // The offer form keeps its own inputs, so neither form pre-fills the other.
  const [oKarat, setOKarat] = useState("");
  const [oGrams, setOGrams] = useState("");
  const [oUnit, setOUnit] = useState("g");
  const [offer, setOffer] = useState("");
  const [offerLot, setOfferLot] = useState(false); // check against the whole estimate
  const [offerRes, setOfferRes] = useState<{ melt: number; pct: number; key: string } | null>(null);

  const [pieces, setPieces] = useState<Piece[]>([]);
  const [est, setEst] = useState<Estimate | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [chat, setChat] = useState<Exchange[]>([]);
  const chatPiece = useRef<ChatPiece | null>(null); // the piece the chat is on, for "what if it's 18K?"
  const lastTurn = useRef<HTMLDivElement>(null);
  const [showNumber, setShowNumber] = useState(false); // desktop: text from your phone
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<number | null>(null);
  // Starter questions are a fixed list, each checked against the live answer
  // engine on Dec 29 2026. They are never taken from what visitors typed.
  const chips = STARTERS[brand];

  const [email, setEmail] = useState("");
  const [alsoNotes, setAlsoNotes] = useState(false);
  const [company, setCompany] = useState(""); // honeypot, hidden from people
  const [saved, setSaved] = useState(false);
  const [ledgerHref, setLedgerHref] = useState("https://offrampgold.com/ledger");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [phone, setPhone] = useState("");
  const [noteSent, setNoteSent] = useState(false);
  const [notePhotos, setNotePhotos] = useState<string[]>([]);
  const [withEstimatePhotos, setWithEstimatePhotos] = useState(false);
  const [sure, setSure] = useState(false); // "Start over" asks once before clearing

  // ── moving between steps ──
  const setView = useCallback((v: PanelView) => {
    touched.current = true;
    setErr(null);
    if (v !== viewNow.current) stack.current.push(viewNow.current);
    viewNow.current = v;
    setViewRaw(v);
  }, []);
  /** Go to a step without leaving the form steps behind it in the Back history. */
  const landOn = useCallback((v: PanelView) => {
    setErr(null);
    stack.current = stack.current.filter((x) => x !== "result" && x !== "value" && x !== v);
    viewNow.current = v;
    setViewRaw(v);
  }, []);
  const goBack = useCallback(() => {
    setErr(null);
    const v = stack.current.pop() ?? COPY[brand].first;
    viewNow.current = v;
    setViewRaw(v);
  }, [brand]);

  useEffect(() => {
    body.current?.scrollTo(0, 0);
    track("panel_view", { view, site: brand, page });
  }, [view, brand, page]);
  // Keep the newest answer in view.
  useEffect(() => {
    if (view === "ask" && chat.length > 0) body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" });
  }, [chat.length, view]);
  useEffect(() => {
    setContext({ panel_site: brand, panel_page: page, panel_embedded: embedded, viewport_width: window.innerWidth });
  }, [brand, page, embedded]);
  useEffect(() => {
    if (err) track("panel_error", { site: brand, view, message: err.slice(0, 80) });
  }, [err, brand, view]);

  const tell = useCallback((msg: Record<string, string>) => {
    window.parent?.postMessage({ source: "offramp-panel", ...msg }, "*");
  }, []);
  const close = useCallback(() => tell({ type: "close" }), [tell]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // ── pricing: always the server, always code ──
  const estimate = useCallback(
    async (items: Piece[]) => {
      const r = await post<Estimate>(`/api/ask/estimate?brand=${brand}`, {
        // An unweighed piece is priced for one gram and shown per gram.
        items: items.map(({ kind, karat, grams }) => ({ kind, karat, grams: grams ?? 1 })),
        sessionId: session.current ?? undefined,
        brand,
      });
      if (r.ok && r.data?.sessionId) session.current = r.data.sessionId;
      return r.ok ? r.data : null;
    },
    [brand]
  );

  // Restore the pieces from earlier in this browser session, then re-price
  // them. Storage is not written until this settles, so a failed request or a
  // quick reload can't wipe what was saved.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let stored: Piece[] = [];
    try {
      const raw = JSON.parse(sessionStorage.getItem(STORE) ?? "[]") as Piece[];
      stored = Array.isArray(raw)
        ? raw.slice(0, 20).map((x) => ({ kind: String(x.kind), karat: String(x.karat), grams: typeof x.grams === "number" ? x.grams : null, photoB64: null }))
        : [];
    } catch {
      /* storage blocked or bad data: start fresh */
    }
    const mine = epoch.current;
    void (stored.length > 0 ? estimate(stored) : Promise.resolve(null)).then((data) => {
      if (mine !== epoch.current) return; // the person started over meanwhile
      if (stored.length === 0) return setHydrated(true);
      if (!data) return; // leave storage as it is and try again on the next load
      if (touched.current) return setHydrated(true); // they are already working: don't overwrite it
      setPieces(stored);
      setEst(data);
      setHydrated(true);
      if (!explicitView && !preset && viewNow.current !== "ask") {
        stack.current.push(viewNow.current);
        viewNow.current = "result";
        setViewRaw("result");
      }
    });
  }, [estimate, explicitView, preset]);
  useEffect(() => {
    if (!hydrated && pieces.length === 0) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify(pieces.map(({ kind, karat, grams }) => ({ kind, karat, grams }))));
    } catch {
      /* storage blocked */
    }
  }, [pieces, hydrated]);

  // ── the estimate form ──
  const clearForm = useCallback(() => {
    photoSeq.current++;
    karatFromPhoto.current = false;
    setKarat("");
    setMark("");
    setPhotoFirst(false);
    setKind("");
    setGrams("");
    setUnit("g");
    setPlated(false);
    setPlatedOk(false);
    setPhotoUrl(null);
    setPhotoB64(null);
    setReading(false);
    setReadNote(null);
    setEditIndex(null);
  }, []);
  /** Open the estimate form: blank for a new piece, or filled in to change one. */
  const startPiece = useCallback(
    (index: number | null) => {
      clearForm();
      if (index != null && pieces[index]) {
        setEditIndex(index);
        setKarat(pieces[index].karat);
        setKind(pieces[index].kind === "other" ? "" : pieces[index].kind);
        setGrams(pieces[index].grams ? String(pieces[index].grams) : "");
      }
      setView("value");
    },
    [clearForm, pieces, setView]
  );

  // The launcher on the host page can ask for a step or report a new page.
  // Only the window that frames us is listened to, and only for those two things.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent || window.parent === window) return;
      const d = e.data as { source?: string; type?: string; view?: string; page?: string; karat?: string; mark?: string; photo?: boolean } | null;
      if (!d || d.source !== "offramp-launcher") return;
      if (d.type === "view" && typeof d.view === "string" && ["value", "offer", "ask", "contact", "book"].includes(d.view)) {
        const picked = typeof d.karat === "string" && KARATS.some(([v]) => v === d.karat) ? d.karat : "";
        if (d.view === "value" && (picked || d.mark || d.photo)) {
          startPiece(null);
          setKarat(picked);
          setMark(d.mark === "other" || d.mark === "plated" ? d.mark : "");
          setPhotoFirst(d.photo === true);
        } else setView(d.view as PanelView);
      }
      if (d.type === "page" && typeof d.page === "string") setPage(d.page.replace(/[^\w\-./]/g, "").slice(0, 120));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [setView, startPiece]);

  const onPhoto = useCallback(
    async (file: File | null) => {
      if (!file) return;
      touched.current = true;
      setPhotoUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(file);
      });
      const seq = ++photoSeq.current;
      // A karat the last photo set does not carry over to a new photo.
      if (karatFromPhoto.current) setKarat("");
      karatFromPhoto.current = false;
      setReadNote(null);
      setPlated(false);
      setPlatedOk(false);
      setReading(true);
      const b64 = await toJpeg(file);
      if (seq !== photoSeq.current) return;
      setPhotoB64(b64);
      if (!b64) {
        setReading(false);
        track("panel_photo_read", { site: brand, result: "unreadable_file" });
        setReadNote("This browser couldn't open that photo. Pick the karat below instead.");
        return;
      }
      const r = await post<{ read: { kindGuess: string | null; karatStamp: string | null; karat: string | null; looksGold: boolean; plated?: boolean } }>(
        "/api/ask/vision",
        { imageBase64: b64, mediaType: "image/jpeg", sessionId: session.current ?? undefined }
      );
      if (seq !== photoSeq.current) return;
      setReading(false);
      const read = r.data?.read;
      if (!r.ok || !read) {
        track("panel_photo_read", { site: brand, result: "service_error" });
        setReadNote("The photo read isn't available right now. Pick the karat below instead.");
        return;
      }
      track("panel_photo_read", { site: brand, result: read.plated ? "plated" : read.karat ? "karat_read" : read.looksGold ? "no_stamp" : "not_gold" });
      if (read.kindGuess) setKind(read.kindGuess);
      if (read.plated) {
        setPlated(true);
        setKarat("");
        setReadNote(
          `AI read of your photo: ${read.karatStamp ?? "a plated or gold-filled mark"}. That mark means a gold layer over another metal, so this tool won't price it as solid gold.`
        );
        return;
      }
      if (read.karat) {
        setKarat(read.karat);
        karatFromPhoto.current = true;
      }
      setReadNote(
        read.karatStamp || read.karat
          ? `AI read of your photo: ${read.karatStamp ?? read.karat?.toUpperCase()}${read.kindGuess ? `, ${read.kindGuess}` : ""}. Check it matches what you see.`
          : read.looksGold
            ? "The AI couldn't read a stamp in this photo. Look inside the band or on the clasp, then pick the karat."
            : "The AI couldn't confirm gold from this photo. Look for a stamp such as 14K, 585 or 750."
      );
    },
    [brand]
  );

  const showValue = useCallback(async () => {
    // A plated read is only overridden by the person confirming what the stamp says.
    if (plated && !platedOk) return setErr("Tick the box to confirm the stamp isn't a plated or gold-filled mark, or send the photo to a person.");
    if (!karat || (plated && karat === "not-sure")) return setErr(plated ? "Pick the karat you can read on the piece." : "Pick the karat stamped on the piece, or Not sure.");
    const g = toGrams(grams, unit);
    if (g >= 100000) return setErr("That weight looks too large. Check the number and the unit.");
    const piece: Piece = { kind: kind || "other", karat, grams: g > 0 ? g : null, photoB64 };
    const next = editIndex != null ? pieces.map((p, i) => (i === editIndex ? { ...piece, photoB64: photoB64 ?? p.photoB64 } : p)) : [...pieces, piece];
    const mine = epoch.current;
    setBusy(true);
    setErr(null);
    const data = await estimate(next);
    if (mine !== epoch.current) return;
    setBusy(false);
    if (!data) return setErr("The gold price isn't loading right now. Try again in a moment, or call us.");
    setPieces(next);
    setEst(data);
    setSaved(false);
    setOfferRes(null);
    track("panel_estimate", { site: brand, pieces: next.length, weighed: g > 0, karat, had_photo: Boolean(photoB64), edited: editIndex != null });
    clearForm();
    landOn("result");
  }, [plated, platedOk, karat, grams, unit, kind, photoB64, editIndex, pieces, estimate, brand, clearForm, landOn]);

  const removePiece = useCallback(
    async (index: number) => {
      const next = pieces.filter((_, i) => i !== index);
      setSaved(false);
      setOfferRes(null);
      if (next.length === 0) {
        setPieces([]);
        setEst(null);
        return landOn(COPY[brand].first);
      }
      const mine = epoch.current;
      setBusy(true);
      const data = await estimate(next);
      if (mine !== epoch.current) return;
      setBusy(false);
      if (!data) return setErr("The gold price isn't loading right now. Try again in a moment, or call us.");
      setPieces(next);
      setEst(data);
    },
    [pieces, estimate, landOn, brand]
  );

  // ── what the estimate adds up to ──
  // Totals cover weighed pieces only; an unweighed piece shows a per-gram value.
  const rows = est ? pieces.map((p, i) => ({ p, i, r: est.items[i] })).filter((x) => x.r) : [];
  const weighed = rows.filter((x) => x.p.grams != null);
  const unweighed = rows.filter((x) => x.p.grams == null);
  const melt = { low: weighed.reduce((t, x) => t + x.r.melt.low, 0), high: weighed.reduce((t, x) => t + x.r.melt.high, 0) };
  const unsure = weighed.some((x) => x.p.karat === "not-sure");
  // An offer can be checked against the whole estimate when every piece is weighed and its karat known.
  const lotReady = weighed.length > 0 && unweighed.length === 0 && !unsure;
  const asOf = est ? new Date(est.spotAsOf).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";

  // ── the offer check ──
  const toOffer = useCallback(() => {
    setOfferLot(lotReady);
    setOffer("");
    setOfferRes(null);
    setView("offer");
  }, [lotReady, setView]);
  const lotKey = `lot|${pieces.length}|${Math.round(melt.low)}|${offer}`;
  const oneKey = `one|${oKarat}|${oGrams}|${oUnit}|${offer}`;
  const usingLot = offerLot && lotReady;

  const checkOffer = async () => {
    const o = parseFloat(offer);
    if (!(o > 0)) return setErr("Enter the offer in dollars.");
    let value = 0;
    if (usingLot) {
      value = melt.low;
    } else {
      const g = toGrams(oGrams, oUnit);
      if (!oKarat) return setErr("Pick the karat stamped on the piece.");
      if (!(g > 0)) return setErr("Enter the weight the buyer used.");
      if (g >= 100000) return setErr("That weight looks too large. Check the number and the unit.");
      const mine = epoch.current;
      setBusy(true);
      setErr(null);
      const data = await estimate([{ kind: "other", karat: oKarat, grams: g, photoB64: null }]);
      if (mine !== epoch.current) return;
      setBusy(false);
      value = data?.items[0]?.melt.low ?? 0;
    }
    if (!(value > 0)) return setErr("The gold price isn't loading right now. Try again in a moment, or call us.");
    const pct = Math.round((o / value) * 100);
    setErr(null);
    setOfferRes({ melt: value, pct, key: usingLot ? lotKey : oneKey });
    requestAnimationFrame(() => offerBox.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    track("panel_offer_checked", { site: brand, pct_of_melt: pct, against: usingLot ? "estimate" : "one_piece" });
  };

  // ── the chat ──
  // The newest question goes to the top of the view, with its answer under it.
  useEffect(() => {
    if (chat.length > 0 && viewNow.current === "ask") lastTurn.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [chat.length]);
  const say = useCallback((x: Exchange) => setChat((c) => [...c, x]), []);

  /** Answer from the published guides. */
  const askGuides = useCallback(
    async (t: string, mine: number) => {
      const r = await post<{ answer?: string; status?: Exchange["status"]; sources?: Exchange["sources"]; sessionId?: string; error?: string }>(
        "/api/ask/chat",
        { question: t, brand, sessionId: session.current ?? undefined }
      );
      if (mine !== epoch.current) return;
      if (r.data?.sessionId) session.current = r.data.sessionId;
      if (!r.ok || !r.data?.answer) return setErr(r.data?.error ?? "The answer service isn't responding. Try again, or ask a person.");
      // The server says what kind of reply this is; the wording check covers an older server.
      const status = r.data.status ?? (isRefusal(r.data.answer) ? "refused" : "answered");
      say({ q: t, a: r.data.answer, by: "ai", sources: r.data.sources ?? [], status });
      track("panel_question", { site: brand, answered: status === "answered", status, sources: (r.data.sources ?? []).length });
    },
    [brand, say]
  );

  /** Read a typed message: do the sum, check the offer, hand to a person, or answer it. */
  const ask = useCallback(
    async (text: string) => {
      const t = text.trim().slice(0, 400);
      if (t.length < 3 || busy) return;
      touched.current = true;
      const mine = epoch.current;
      const intent = readIntent(t, chatPiece.current);
      setErr(null);
      setQ("");
      if (intent.type !== "question") track("panel_chat_action", { site: brand, action: intent.type });
      const karatChoices = (["10k", "14k", "18k", "22k", "24k"] as const).map((k) => ({ label: k.toUpperCase(), say: `It's ${k.toUpperCase()}` }));

      switch (intent.type) {
        case "person":
          return say({ q: t, a: "Here’s how to reach a person at Offramp.", by: "note", person: true });
        case "plated":
          return say({ q: t, a: "That mark means a thin layer of gold over another metal, so its weight doesn’t give a gold value and this tool won’t price it. A person can still take a look.", by: "note", person: true });
        case "other-karat":
          return say({ q: t, a: "This tool prices 10K, 14K, 18K, 22K and 24K. For another karat, ask a person and they’ll work it out with you.", by: "note", person: true });
        case "ounces":
          return say({ q: t, a: "Which ounce is that? A troy ounce, used for gold, is 31.1 grams. A kitchen-scale ounce is 28.35 grams. Send me the weight in grams and I’ll work it out.", by: "note" });
        case "unclear":
          return say({ q: t, a: "I’d rather ask than guess the total. Send one piece at a time, with its karat and its own weight, such as “14K, 5 grams”.", by: "note" });
        case "need-karat":
          chatPiece.current = { karat: null, grams: intent.grams };
          return say({ q: t, a: `${intent.grams} grams. What karat is stamped on it?`, by: "note", chips: karatChoices });
        case "need-weight":
          chatPiece.current = { karat: intent.karat, grams: null };
          return say({ q: t, a: `${intent.karat.toUpperCase()}. What does it weigh in grams? A kitchen scale is close enough to start.`, by: "note" });
        case "offer":
        case "estimate": {
          if (intent.type === "offer" && (!intent.karat || !intent.grams)) {
            setOffer(String(intent.offer));
            setOKarat(intent.karat ?? "");
            setOGrams(intent.grams ? String(intent.grams) : "");
            setOUnit("g");
            setOfferLot(false);
            setOfferRes(null);
            say({ q: t, a: "I’ve put that offer in the offer check. Add the karat and weight there to see what share of the gold it is.", by: "note" });
            return setView("offer");
          }
          const list: Piece[] =
            intent.type === "offer"
              ? [{ kind: "other", karat: intent.karat as string, grams: intent.grams, photoB64: null }]
              : intent.pieces.map((x) => ({ kind: "other", karat: x.karat, grams: x.grams, photoB64: null }));
          setBusy(true);
          const data = await estimate(list);
          if (mine !== epoch.current) return;
          if (!data) {
            setBusy(false);
            return setErr("The gold price isn't loading right now. Try again in a moment, or call us.");
          }
          const total = data.items.reduce((sum, x) => sum + x.melt.low, 0);
          const last = list[list.length - 1];
          chatPiece.current = list.length === 1 ? { karat: last.karat, grams: last.grams } : null;
          const day = new Date(data.spotAsOf).toLocaleDateString("en-US", { month: "long", day: "numeric" });
          const what = list.map((x) => `${x.grams} g of ${x.karat.toUpperCase()}`).join(" and ");
          if (intent.type === "offer") {
            const pct = Math.round((intent.offer / total) * 100);
            say({ q: t, a: `${usd(intent.offer)} is ${pct}% of the gold in ${what}, which comes to ${usd2(total)} at ${usd2(data.spot)} an ounce (${day}). ${pct >= 100 ? "That’s at or above the gold itself, so recheck the weight and karat." : "Buyers keep a margin for testing and refining, so offers come in under 100%. A second quote is the easiest check."}`, by: "sum", pieces: list });
          } else {
            say({ q: t, a: `The gold in ${what} comes to ${usd2(total)} at ${usd2(data.spot)} an ounce (${day}). That’s before fees and isn’t an offer. Stones, craftsmanship and collector value are separate.`, by: "sum", pieces: list });
            if (intent.alsoAsk) await askGuides(t, mine);
          }
          if (mine === epoch.current) setBusy(false);
          return;
        }
      }
      setBusy(true);
      await askGuides(t, mine);
      if (mine === epoch.current) setBusy(false);
    },
    [brand, busy, say, askGuides, estimate, setView]
  );
  /** A photo sent in the chat: the AI reads the stamp, then the chat asks for the weight. */
  const askPhoto = useCallback(
    async (file: File | null) => {
      if (!file || busy) return;
      touched.current = true;
      const mine = epoch.current;
      setBusy(true);
      setErr(null);
      const b64 = await toJpeg(file);
      const r = b64
        ? await post<{ read: { karatStamp: string | null; karat: string | null; plated?: boolean } }>("/api/ask/vision", { imageBase64: b64, mediaType: "image/jpeg", sessionId: session.current ?? undefined })
        : null;
      if (mine !== epoch.current) return;
      setBusy(false);
      const read = r?.data?.read;
      const seen = read?.karatStamp ?? read?.karat?.toUpperCase();
      track("panel_photo_read", { site: brand, in_chat: true, result: !read ? "service_error" : read.plated ? "plated" : read.karat ? "karat_read" : "no_stamp" });
      if (read?.plated) return say({ q: "Photo of a stamp", a: `I read ${seen ?? "a plated mark"}. That means a gold layer over another metal, so this tool won’t price it.`, by: "ai", status: "answered", person: true });
      if (read?.karat) {
        chatPiece.current = { karat: read.karat, grams: chatPiece.current?.grams ?? null };
        return say({ q: "Photo of a stamp", a: `I read ${seen}. Check it matches what you see. What does the piece weigh in grams?`, by: "ai", status: "answered" });
      }
      say({ q: "Photo of a stamp", a: "I couldn’t read a stamp in that photo. Try a closer one with light from the side, or send it to a person.", by: "ai", status: "answered", person: true });
    },
    [brand, busy, say]
  );
  /** Keep pieces worked out in the chat as part of the visitor's estimate. */
  const keepFromChat = useCallback(
    async (more: Piece[]) => {
      const next = [...pieces, ...more].slice(0, 20);
      const mine = epoch.current;
      setBusy(true);
      const data = await estimate(next);
      if (mine !== epoch.current) return;
      setBusy(false);
      if (!data) return setErr("The gold price isn't loading right now. Try again in a moment, or call us.");
      setPieces(next);
      setEst(data);
      setSaved(false);
      setOfferRes(null);
      track("panel_estimate", { site: brand, pieces: next.length, weighed: true, from_chat: true });
      setView("result");
    },
    [pieces, estimate, brand, setView]
  );
  /** Hand the conversation to a person: it becomes the start of a note they can read and edit first. */
  const askAPerson = useCallback(
    (question: string) => {
      setNoteSent(false);
      setNote((cur) => {
        if (cur.trim()) return cur;
        const said = chat.filter((x) => x.by !== "note" && x.q !== question).slice(-3).map((x) => `- ${x.q}`);
        const lines = pieces.map((x) => `- ${x.karat.toUpperCase()}${x.grams ? `, ${x.grams} g` : ", not weighed"}`);
        return [question ? `My question: ${question}` : "I'd like to talk about this.", said.length ? `\nI also asked:\n${said.join("\n")}` : "", lines.length ? `\nMy pieces:\n${lines.join("\n")}` : ""].filter(Boolean).join("\n");
      });
      setView("contact");
    },
    [setView, chat, pieces]
  );

  // ── saving and notes ──
  const save = useCallback(async () => {
    if (!EMAIL.test(email.trim())) return setErr("Enter an email address to save this under.");
    const mine = epoch.current;
    setBusy(true);
    setErr(null);
    const r = await post<{ success?: boolean; error?: string; leadId?: string; itemIds?: (string | null)[] }>("/api/ask/lead", {
      email: email.trim(),
      consentMarketing: alsoNotes,
      sessionId: session.current,
      items: pieces.map(({ kind, karat, grams }) => ({ kind, karat, grams })),
      brand,
      page,
      company,
    });
    if (mine !== epoch.current) return;
    setBusy(false);
    if (!r.ok || !r.data?.success) return setErr(r.data?.error ?? "That didn't save. Try again.");
    setSaved(true);
    track("panel_saved", { site: brand, pieces: pieces.length, wants_updates: alsoNotes });
    if (session.current) setLedgerHref(`https://offrampgold.com/ledger?session=${encodeURIComponent(session.current)}`);
    try {
      sessionStorage.setItem("ask-ledger-email", email.trim().toLowerCase());
    } catch {
      /* private mode */
    }
    // Lets /ledger see that this browser made the save, so it can attach it
    // without asking. Inside another site's frame this storage is separate
    // from offrampgold.com's, and the ledger then lists the save to add by hand.
    try {
      if (session.current) localStorage.setItem("offramp-ledger-session", session.current);
    } catch {
      /* private mode */
    }
    // Photos are stored only now, after the person chose to save.
    pieces.forEach((p, i) => {
      const itemId = r.data?.itemIds?.[i];
      if (!p.photoB64 || !itemId || !r.data?.leadId || !session.current) return;
      void post("/api/ask/photo", { leadId: r.data.leadId, sessionId: session.current, itemId, imageBase64: p.photoB64 });
    });
  }, [email, alsoNotes, pieces, brand, page, company]);

  const estimatePhotos = [...pieces.map((p) => p.photoB64), photoB64].filter((x): x is string => Boolean(x));
  const sendNote = useCallback(async () => {
    if (!EMAIL.test(email.trim())) return setErr("Enter an email address so Offramp can reply.");
    const photos = [...notePhotos, ...(withEstimatePhotos ? estimatePhotos : [])];
    if (photos.length > 4) return setErr("A note can carry four photos. Remove some, or leave out the estimate photos.");
    if (!note.trim() && photos.length === 0) return setErr("Write a line about what you have, or add a photo first.");
    const mine = epoch.current;
    setBusy(true);
    setErr(null);
    const r = await post<{ success?: boolean; error?: string }>("/api/inquiry", {
      email: email.trim(),
      phone: phone.trim(),
      reason,
      note: note.trim(),
      photos,
      page,
      brand,
      company,
    });
    if (mine !== epoch.current) return;
    setBusy(false);
    if (!r.ok || !r.data?.success) return setErr(r.data?.error ?? "That didn't send. Try again, or call.");
    setNoteSent(true);
    setNote("");
    setNotePhotos([]);
    setWithEstimatePhotos(false);
    track("panel_note_sent", { site: brand, reason: reason || "not given", photos: photos.length });
  }, [email, phone, reason, note, notePhotos, withEstimatePhotos, estimatePhotos, page, brand, company]);

  const addNotePhotos = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, 4);
    const out: string[] = [];
    for (const f of picked) {
      const b = await toJpeg(f);
      if (b) out.push(b);
    }
    if (out.length < picked.length) setErr("One photo couldn't be read here. Try a JPEG, or a screenshot of it.");
    setNotePhotos((cur) => [...cur, ...out].slice(0, 4));
  }, []);

  /** Start over: nothing typed, saved in this browser, or still on its way back survives. */
  const reset = useCallback(() => {
    epoch.current++;
    session.current = null;
    stack.current = [];
    touched.current = true;
    try {
      sessionStorage.removeItem("ask-ledger-email");
    } catch {
      /* private mode */
    }
    clearForm();
    setOKarat("");
    setOGrams("");
    setOUnit("g");
    setOffer("");
    setOfferLot(false);
    setOfferRes(null);
    setPieces([]);
    setEst(null);
    setHydrated(true);
    setBusy(false);
    setQ("");
    setChat([]);
    setFeedback(null);
    setEmail("");
    setAlsoNotes(false);
    setSaved(false);
    setLedgerHref("https://offrampgold.com/ledger");
    setNote("");
    setReason("");
    setPhone("");
    setNoteSent(false);
    setNotePhotos([]);
    setWithEstimatePhotos(false);
    setErr(null);
    chatPiece.current = null;
    viewNow.current = COPY[brand].first;
    setViewRaw(COPY[brand].first);
  }, [clearForm, brand]);

  // ── shared pieces of the forms ──
  const pickKarat = (v: string) => {
    touched.current = true;
    karatFromPhoto.current = false;
    setErr(null);
    setKarat(v);
  };
  const stampHelp = (
    <details className="op-help">
      <summary>Where do I look?</summary>
      <p>
        Inside a ring band, on a clasp, or on the back of a pendant. 417 means 10K, 585 is 14K, 750 is 18K, 916 is 22K and 999 is 24K. GP, GF,
        HGE or a fraction such as 1/20 means plated or gold filled, which this tool doesn&apos;t price.
      </p>
    </details>
  );
  const weightField = (id: string, value: string, setValue: (v: string) => void, u: string, setU: (v: string) => void, hint: string) => (
    <div className="op-l">
      <label htmlFor={id}>
        Weight {hint && <small>{hint}</small>}
      </label>
      <div className="op-wt">
        <input
          id={id}
          className="op-i"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={value}
          onChange={(e) => {
            touched.current = true;
            setValue(e.target.value);
          }}
        />
        <select className="op-i" aria-label="Unit of weight" value={u} onChange={(e) => setU(e.target.value)}>
          {UNITS.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {u !== "g" && toGrams(value, u) > 0 && <small>That is {toGrams(value, u)} grams.</small>}
      {u === "dwt" && !value && <small>dwt is pennyweight, the unit many shops weigh in.</small>}
    </div>
  );
  const honeypot = (
    <input className="op-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="company" value={company} onChange={(e) => setCompany(e.target.value)} />
  );
  const pieceLabel = (p: Piece) =>
    `${label(KARATS, p.karat)}${p.kind !== "other" ? ` ${label(KINDS, p.kind).toLowerCase()}` : ""}${p.grams ? `, ${p.grams} g` : ", not weighed"}`;

  // ── reaching a person ──
  const smsBody =
    pieces.length > 0 && est
      ? `Hi Offramp, I have ${pieces.slice(0, 4).map(pieceLabel).join("; ")}.${lotReady ? ` Your estimate shows ${span(melt)} of gold.` : ""} Can you help?`
      : "Hi Offramp, I have a question about some gold.";
  // Opening a text app only works from a phone. On a computer, show the number to text instead.
  const textUs = (e: React.MouseEvent) => {
    track("panel_text_click", { site: brand, view });
    if (!window.matchMedia("(pointer: coarse)").matches) {
      e.preventDefault();
      setShowNumber((v) => !v);
    }
  };
  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(PHONE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErr(`Copying isn't allowed here. The number is ${PHONE}.`);
    }
  };
  const callProps = { href: `tel:${PHONE_E164}`, target: "_top", onClick: () => track("panel_call_click", { site: brand, view }) };
  const textProps = { href: smsHref(smsBody), target: "_top", onClick: textUs };
  const numberBox = showNumber && (
    <p className="op-number" role="status">
      Text <b>{PHONE}</b> from your phone. A photo of the stamp helps.
      <button type="button" onClick={copyNumber}>{copied ? "Copied" : "Copy number"}</button>
    </p>
  );
  const goBook = () => {
    track("panel_book_click", { site: brand });
    if (embedded) tell({ type: "go", to: "consult" });
    else window.location.assign("/consult");
  };

  // A step with nothing to show falls back to the site's first tab, never a blank screen.
  const first = COPY[brand].first;
  const shown: PanelView = view === "home" || (view === "result" && (!est || pieces.length === 0)) ? first : view;
  const tab: Tab | null = shown === "value" || shown === "result" ? "value" : shown === "offer" ? "offer" : shown === "ask" ? "ask" : null;
  const offerShown = offerRes && offerRes.key === (usingLot ? lotKey : oneKey) ? offerRes : null;
  const goTab = (t: Tab) => {
    if (t === tab && shown !== "result") return;
    if (t === "value") {
      if (pieces.length > 0 && est) return setView("result");
      return karat || grams || photoUrl ? setView("value") : startPiece(null);
    }
    if (t === "offer") return offer ? setView("offer") : toOffer();
    setView("ask");
  };
  const somethingToLose = pieces.length > 0 || chat.length > 0 || note.trim().length > 0;
  const H = inline ? "h2" : "h1";

  const upload = (
    <label className={photoFirst || photoUrl ? "op-photo op-photo-big" : "op-photo"}>
      <Icon name="camera" />
      <span>
        <b>{photoUrl ? "Use a different photo" : "Upload your photo"}</b>
        <small>{photoFirst || photoUrl ? "A close-up of the mark. AI reads the stamp, never the price. Offramp doesn’t keep the photo unless you save." : "Use a close-up of the mark. AI reads the stamp."}</small>
      </span>
      <input className="op-file" type="file" accept="image/*" aria-label="Upload a photo of the stamp" onChange={(e) => onPhoto(e.target.files?.[0] ?? null)} />
    </label>
  );

  return (
    <div className={`op op-${brand}${embedded ? "" : inline ? " op-inline" : " op-page"}`}>
      {/* The person side */}
      <aside className="op-side" aria-label="Talk with a live person">
        <div className="op-side-in">
          <p className="op-live">Talk with a live person</p>
          <p className="op-when">{PHONE} &middot; {HOURS_SHORT}</p>
          <ul className="op-ways">
            <li>
              <a {...textProps}>
                <Icon name="text" />
                <span>Text us</span>
              </a>
            </li>
            <li>
              <a {...callProps}>
                <Icon name="phone" />
                <span className="op-wide">{PHONE}</span>
                <span className="op-slim">Call</span>
              </a>
            </li>
            <li>
              <button type="button" aria-current={shown === "contact" ? "step" : undefined} onClick={() => setView("contact")}>
                <Icon name="mail" />
                <span className="op-wide">Send a note or photo</span>
                <span className="op-slim">Note</span>
              </button>
            </li>
            <li>
              <button type="button" aria-current={shown === "book" ? "step" : undefined} onClick={() => setView("book")}>
                <Icon name="calendar" />
                <span className="op-wide">Book a call</span>
                <span className="op-slim">Book</span>
              </button>
            </li>
          </ul>
          <p className="op-hours">
            {HOURS}. Outside those hours, text or send a note and a person will reply.
            <span>{COPY[brand].owner}.</span>
          </p>
        </div>
      </aside>

      {/* The tool side */}
      <section className="op-main" aria-label="Estimate, check an offer or ask">
        <header className="op-h">
          <div className="op-tabs" role="group" aria-label="What would you like to do?">
            {COPY[brand].order.map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => goTab(t)}>
                {TABS[t]}
              </button>
            ))}
          </div>
          {embedded && (
            <button type="button" className="op-x" aria-label="Close" onClick={close}>
              <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
            </button>
          )}
        </header>

        <div className="op-b" ref={body}>
          {numberBox}
          {!(shown === "ask" || shown === "value" || shown === "offer") && <p className="op-k">{STEP_LABEL[shown]}</p>}

          {shown === "value" && (
            <>
              <H className="op-t">
                {editIndex != null ? (pieces[editIndex]?.grams ? "Change this piece" : "Add the weight") : pieces.length > 0 ? `What does piece ${pieces.length + 1} say?` : "What does the stamp say?"}
              </H>
              {(photoFirst || photoUrl) && upload}
              {photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="op-shot" src={photoUrl} alt="Your photo" />
              )}
              <div aria-live="polite">
                {reading && <p className="op-note">Reading your photo…</p>}
                {readNote && <p className="op-note">{readNote}</p>}
              </div>
              {plated && (
                <label className="op-check">
                  <input type="checkbox" checked={platedOk} onChange={(e) => setPlatedOk(e.target.checked)} />
                  <span>I&apos;ve looked at the piece. Its stamp does not say GP, GF, HGE or a fraction such as 1/20.</span>
                </label>
              )}
              <StampPicker value={karat} onPick={pickKarat} mark={mark} setMark={setMark} notSure={!plated} onPerson={() => setView("contact")} />
              {mark !== "plated" && (
                <>
                  {karat === "not-sure" && <p className="op-note">That&apos;s fine. You&apos;ll get a range from 10K to 18K, which covers most jewelry. A photo of the mark can narrow it.</p>}
                  {weightField("op-weight", grams, setGrams, unit, setUnit, "without stones. Leave blank for a value per gram")}
                  <button type="button" className="op-go" disabled={busy || reading} onClick={showValue}>
                    {busy ? "Pricing…" : editIndex != null ? "Update my estimate" : "Show my estimate"}
                  </button>
                </>
              )}
              {!photoFirst && !photoUrl && upload}
              {stampHelp}
            </>
          )}

          {shown === "result" && est && (
            <>
              {weighed.length > 0 && (
                <>
                  <H className="op-t">Estimated gold content</H>
                  <p className="op-n">{span(melt)}</p>
                  <p className="op-before">
                    Before fees. This isn&apos;t an offer.
                    <small>Stones, craftsmanship and collector value are separate.</small>
                  </p>
                </>
              )}
              {unweighed.length > 0 && (
                <>
                  {weighed.length === 0 && <H className="op-t">Gold content per gram</H>}
                  {unweighed.map((x) => (
                    <p key={x.i} className={weighed.length === 0 ? "op-n" : "op-per"}>
                      {perGram(x.r.melt)}
                      <small> per gram of {x.p.karat === "not-sure" ? "10K to 18K" : label(KARATS, x.p.karat)}</small>
                    </p>
                  ))}
                  <p className="op-before">
                    Multiply by the weight in grams. A kitchen scale is close enough to start.
                    {weighed.length === 0 && <small>Before fees. This isn&apos;t an offer.</small>}
                  </p>
                </>
              )}
              <ul className="op-rows">
                {pieces.map((piece, i) => (
                  <li key={i}>
                    <span>{pieceLabel(piece)}</span>
                    <span className="op-acts">
                      <button type="button" className="op-x2" disabled={busy} onClick={() => startPiece(i)}>
                        {piece.grams ? "Edit" : "Add weight"}
                      </button>
                      <button type="button" className="op-x2" disabled={busy} onClick={() => removePiece(i)}>
                        Remove
                      </button>
                    </span>
                  </li>
                ))}
                <li>
                  <span>Gold price per troy ounce, {asOf}</span>
                  <b>{usd2(est.spot)}</b>
                </li>
                {weighed.length === 1 && weighed[0].p.grams && !unsure && (
                  <li>
                    <span>Value per gram of {label(KARATS, weighed[0].p.karat)}</span>
                    <b>{usd2(weighed[0].r.melt.low / weighed[0].p.grams)}</b>
                  </li>
                )}
              </ul>
              {unsure && <p className="op-note">The range is wide because the karat isn&apos;t known yet.</p>}
              {pieces.some((x) => x.kind === "coin") && <p className="op-note">A coin can be worth more than its gold. Look up the coin itself before selling it for melt.</p>}
              {brand === "goldbuyer" && lotReady ? (
                <button type="button" className="op-go" onClick={() => { track("panel_result_click", { action: "offer" }); toOffer(); }}>Check an offer against this</button>
              ) : weighed.length === 0 ? (
                <button type="button" className="op-go" onClick={() => { track("panel_result_click", { action: "add_weight" }); startPiece(unweighed[0]?.i ?? 0); }}>Add the weight</button>
              ) : (
                <>
                  {/* A phone can text; a computer is better at a note */}
                  <div className="op-two op-narrow">
                    <a className="op-go" {...textProps}>
                      <Icon name="text" />
                      Text us about it
                    </a>
                    <a className="op-go op-alt" {...callProps}>
                      <Icon name="phone" />
                      Call
                    </a>
                  </div>
                  <div className="op-two op-broad">
                    <button type="button" className="op-go" onClick={() => { track("panel_result_click", { action: "note" }); askAPerson(""); }}>
                      <Icon name="mail" />
                      Send this to a person
                    </button>
                    <button type="button" className="op-go op-alt" onClick={() => setView("book")}>
                      <Icon name="calendar" />
                      Book a call
                    </button>
                  </div>
                </>
              )}
              <div className="op-links">
                {!(brand === "goldbuyer" && lotReady) && weighed.length > 0 && <button type="button" onClick={() => { track("panel_result_click", { action: "offer" }); toOffer(); }}>Check an offer</button>}
                <button type="button" onClick={() => { track("panel_result_click", { action: "add_piece" }); startPiece(null); }}>Add another piece</button>
              </div>
              <button type="button" className="op-save" onClick={() => { track("panel_result_click", { action: "save" }); setView("save"); }}>
                {saved ? "In your Gold Ledger" : "Add to Gold Ledger"}
                <Icon name={saved ? "arrow" : "plus"} />
              </button>
            </>
          )}

          {shown === "offer" && (
            <>
              <H className="op-t">What share of the gold is the offer?</H>
              {usingLot ? (
                <>
                  <p className="op-p">
                    Checking against your estimate: {pieces.length === 1 ? pieceLabel(pieces[0]) : `${pieces.length} pieces`}, {usd2(melt.low)} of
                    gold today. Enter what the buyer offered for {pieces.length === 1 ? "it" : "all of them"}, after any fees.
                  </p>
                  <button type="button" className="op-x2" style={{ marginBottom: 12 }} onClick={() => { setOfferLot(false); setOfferRes(null); }}>
                    Check a different piece instead
                  </button>
                </>
              ) : (
                <>
                  <p className="op-p">Enter what the buyer weighed and what they offered, after any fees.</p>
                  <p className="op-l" style={{ marginBottom: 0 }}>Karat stamp</p>
                  <StampPicker value={oKarat} onPick={(v) => { touched.current = true; setOKarat(v); }} mark={oMark} setMark={setOMark} onPerson={() => setView("contact")} />
                  {weightField("op-oweight", oGrams, setOGrams, oUnit, setOUnit, "of the metal, from the buyer’s quote")}
                </>
              )}
              <label className="op-l">
                Their offer, in dollars
                <input
                  className="op-i"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={offer}
                  onChange={(e) => {
                    touched.current = true;
                    setOffer(e.target.value);
                  }}
                />
              </label>
              <button type="button" className="op-go" disabled={busy} onClick={checkOffer}>
                {busy ? "Checking…" : "Check it"}
              </button>
              <div aria-live="polite">
                {offerShown && (
                  <div className="op-card" ref={offerBox}>
                    <p className="op-k">Share of the gold content</p>
                    <p className="op-n">{offerShown.pct}%</p>
                    <div className="op-bar" aria-hidden="true">
                      <em style={{ width: `${Math.min(100, offerShown.pct)}%` }} />
                    </div>
                    <p className="op-p">
                      The gold in {usingLot && pieces.length > 1 ? "them" : "it"} is worth {usd2(offerShown.melt)} today.{" "}
                      {offerShown.pct >= 100
                        ? "The offer is at or above that, so recheck the weight and karat. The piece may also carry value beyond its gold."
                        : "A buyer keeps a margin for testing and refining, so offers come in under 100%. A second quote is the easiest check."}
                    </p>
                    <p className="op-s">Stones and other materials add weight that isn&apos;t gold. This says nothing about whether the piece is genuine.</p>
                    <div className="op-links">
                      <a {...textProps}>Talk it over by text</a>
                      <a {...callProps}>Call {PHONE}</a>
                    </div>
                  </div>
                )}
              </div>
              {!usingLot && stampHelp}
            </>
          )}

          {shown === "ask" && (
            <>
              {chat.length === 0 && (
                <>
                  <H className="op-t">{brand === "goldvsbitcoin" ? "Ask about gold" : "Ask anything about your gold"}</H>
                  <p className="op-p">
                    AI answers from our published guides and shows its source. Type a karat and weight, or send a photo of the stamp, and you get the
                    gold content, worked out from the day&apos;s price.
                  </p>
                  <div className="op-starters">
                    {(brand === "goldvsbitcoin" ? chips : [EXAMPLE, ...chips]).map((c) => (
                      <button key={c} type="button" disabled={busy} onClick={() => ask(c)}>
                        {c}
                        <Icon name="arrow" />
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div aria-live="polite">
                {chat.map((x, i) => {
                  const refused = x.by === "ai" && (x.status ? x.status !== "answered" : isRefusal(x.a));
                  const last = i === chat.length - 1;
                  return (
                    <div key={i} className="op-turn" ref={last ? lastTurn : undefined}>
                      <p className="op-q">{x.q}</p>
                      <div className="op-a">
                        <span className="op-ai">{x.by === "ai" ? "AI answer" : x.by === "sum" ? "Worked out from the gold price" : "Offramp"}</span>
                        {x.a}
                        {x.sources && x.sources.length > 0 && !refused && (
                          <small>
                            From:{" "}
                            {x.sources.map((s, j) => (
                              <span key={s.url}>
                                {j > 0 && " · "}
                                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
                              </span>
                            ))}
                          </small>
                        )}
                      </div>
                      {(last || x.pieces) && (
                        <div className="op-next">
                          {x.pieces && <button type="button" className="op-c" disabled={busy} onClick={() => keepFromChat(x.pieces ?? [])}>Open this estimate</button>}
                          {last && x.chips?.map((c) => (
                            <button key={c.label} type="button" className="op-c" disabled={busy} onClick={() => ask(c.say)}>{c.label}</button>
                          ))}
                          {last && (x.person || refused || x.pieces) && (
                            <>
                              <a className="op-c" {...callProps}>Call</a>
                              <a className="op-c" {...textProps}>Text us</a>
                              <button type="button" className="op-c" onClick={() => askAPerson(x.q)}>Send this to a person</button>
                            </>
                          )}
                          {last && x.by === "ai" && !refused && !x.person && (x.sources?.length ?? 0) > 0 && feedback !== i && (
                            <>
                              <span className="op-s">Did this answer it?</span>
                              <button
                                type="button"
                                className="op-c"
                                onClick={() => {
                                  track("panel_answer_feedback", { site: brand, helpful: true });
                                  setFeedback(i);
                                }}
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                className="op-c"
                                onClick={() => {
                                  track("panel_answer_feedback", { site: brand, helpful: false });
                                  setFeedback(i);
                                  askAPerson(x.q);
                                }}
                              >
                                No, ask a person
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {busy && <p className="op-s">Working on it…</p>}
              </div>
            </>
          )}

          {shown === "contact" && (
            <>
              {noteSent ? (
                <>
                  <H className="op-t">Sent. A person will read it.</H>
                  <p className="op-p">Your note is with Offramp, with your email so someone can reply. If it&apos;s quicker, call or text {PHONE}.</p>
                  <button type="button" className="op-go op-alt" onClick={() => setNoteSent(false)}>Send another note</button>
                </>
              ) : (
                <>
                  <H className="op-t">What do you have?</H>
                  <label className="op-l">
                    <span className="op-hide">Your note</span>
                    <textarea className="op-i" maxLength={2000} value={note} placeholder="A ring from my mother, stamped 18K…" onChange={(e) => setNote(e.target.value)} />
                  </label>
                  <label className="op-l">
                    Your email
                    <input className="op-i" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </label>
                  <label className="op-photo">
                    <Icon name="camera" />
                    <span>
                      <b>{notePhotos.length > 0 ? `${notePhotos.length} photo${notePhotos.length > 1 ? "s" : ""} attached. Add another` : "Add photos"}</b>
                      <small>Up to four. They go to Offramp with your note.</small>
                    </span>
                    <input className="op-file" type="file" accept="image/*" multiple aria-label="Add photos to your note" onChange={(e) => addNotePhotos(e.target.files)} />
                  </label>
                  {notePhotos.length > 0 && (
                    <button type="button" className="op-x2" style={{ marginBottom: 12 }} onClick={() => setNotePhotos([])}>
                      Remove the photos
                    </button>
                  )}
                  {estimatePhotos.length > 0 && (
                    <label className="op-check">
                      <input type="checkbox" checked={withEstimatePhotos} onChange={(e) => setWithEstimatePhotos(e.target.checked)} />
                      <span>
                        Also send the {estimatePhotos.length === 1 ? "photo" : `${estimatePhotos.length} photos`} from my estimate.
                      </span>
                    </label>
                  )}
                  <details className="op-help">
                    <summary>Add a phone number or topic (optional)</summary>
                    <label className="op-l" style={{ marginTop: 10 }}>
                      Phone
                      <input className="op-i" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </label>
                    <label className="op-l">
                      What can we help with?
                      <select className="op-i" value={reason} onChange={(e) => setReason(e.target.value)}>
                        <option value="">Choose one</option>
                        {REASON_CHOICES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                  </details>
                  {honeypot}
                  <button type="button" className="op-go" disabled={busy} onClick={sendNote}>
                    {busy ? "Sending…" : "Send to a person"}
                  </button>
                  <p className="op-s">
                    Offramp doesn&apos;t sell your information. <a href="https://offrampgold.com/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
                  </p>
                </>
              )}
            </>
          )}

          {shown === "book" && (
            <>
              <H className="op-t">Fifteen minutes, by phone or in Austin</H>
              <p className="op-p">A free call with Michael at Offramp. No fee, and no requirement to sell.</p>
              <button type="button" className="op-go" onClick={goBook}>
                <Icon name="calendar" />
                See open times
              </button>
              <p className="op-s">{OFFICE}</p>
              {pieces.length > 0 && !saved && (
                <>
                  <hr className="op-hr" />
                  <p className="op-p">Want your estimate on file for the call? Save it first.</p>
                  <button type="button" className="op-go op-alt" onClick={() => setView("save")}>Add to Gold Ledger</button>
                </>
              )}
            </>
          )}

          {shown === "save" &&
            (saved ? (
              <>
                <H className="op-t">Saved to your Gold Ledger</H>
                <p className="op-p">Your {pieces.length === 1 ? "piece is" : "pieces are"} kept under {email.trim()}. Sign in with that email to see {pieces.length === 1 ? "it" : "them"}.</p>
                <a className="op-go" href={ledgerHref} target={embedded || inline ? "_blank" : undefined} rel="noopener noreferrer">
                  Open Gold Ledger
                  <Icon name="arrow" />
                </a>
                <button type="button" className="op-go op-alt" onClick={() => startPiece(null)}>Add another piece</button>
              </>
            ) : (
              <>
                <H className="op-t">{pieces.length > 0 ? "Keep this in your Gold Ledger" : "Start with one piece"}</H>
                <p className="op-p">
                  {pieces.length > 0 ? "Your pieces and today's number, in one place. No password." : "Work out what a piece holds first, then keep it here."}
                </p>
                {pieces.length > 0 ? (
                  <>
                    <label className="op-l">
                      Your email
                      <input className="op-i" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </label>
                    <label className="op-check">
                      <input type="checkbox" checked={alsoNotes} onChange={(e) => setAlsoNotes(e.target.checked)} />
                      <span>Also email me when gold moves. Optional.</span>
                    </label>
                    {honeypot}
                    <button type="button" className="op-go" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save it"}</button>
                    <p className="op-s">
                      Kept by Offramp. We don&apos;t sell your information. <a href="https://offrampgold.com/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
                    </p>
                  </>
                ) : (
                  <button type="button" className="op-go" onClick={() => startPiece(null)}>Start an estimate</button>
                )}
              </>
            ))}

          {err && <p className="op-err" role="alert">{err}</p>}
        </div>

        {shown === "ask" && (
          <form
            className="op-ask"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim().length < 3) return setErr("Type your question first.");
              void ask(q);
            }}
          >
            <label className="op-clip">
              <Icon name="camera" />
              <span>Photo</span>
              <input className="op-file" type="file" accept="image/*" aria-label="Send a photo of the stamp" disabled={busy} onChange={(e) => { void askPhoto(e.target.files?.[0] ?? null); e.target.value = ""; }} />
            </label>
            <input className="op-i" type="text" maxLength={400} value={q} placeholder="Ask, or type 14K, 22 g" aria-label="Your message" enterKeyHint="send" onChange={(e) => setQ(e.target.value)} />
            <button type="submit" className="op-send" disabled={busy} aria-label="Send">
              <Icon name="arrow" />
            </button>
          </form>
        )}

        <footer className="op-f">
          {sure ? (
            <>
              <span role="alert">Clear everything you&apos;ve entered?</span>
              <span className="op-acts">
                <button type="button" onClick={() => { setSure(false); reset(); }}>Yes, clear</button>
                <button type="button" onClick={() => setSure(false)}>Keep it</button>
              </span>
            </>
          ) : (
            <>
              {tab && shown !== "result" ? (
                <span>{tab === "ask" ? "AI can be wrong. Questions are kept, without your name, to improve the answers." : "No name or email needed."}</span>
              ) : <button type="button" onClick={goBack}><Icon name="back" /> Back</button>}
              {somethingToLose && <button type="button" onClick={() => setSure(true)}>Start over</button>}
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
