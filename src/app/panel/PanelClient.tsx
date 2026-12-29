"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { REASON_CHOICES } from "@/lib/reasons";
import { setContext, track } from "@/lib/analytics";

/*
  The Offramp panel: one decision tree on all three sites.
    value   photo or karat + weight -> gold content and a fair-offer band
    offer   an offer you already have -> what share of the gold content it is
    ask     grounded Q&A from the published guides
    contact call, text, or send a note with the photos
    book    the free consult calendar
    save    keep the estimate under an email (the Gold Ledger)

  Every dollar figure comes from /api/ask/estimate (code, live spot). The
  model only reads a stamp from a photo or answers from the guides, and the
  panel says so wherever it does. Nothing is asked for before a number is
  shown. Records stay in Offramp's own database, tagged with site and page.

  Three rules from the Dec 28 review, kept on purpose:
    - Start blank. No karat is assumed, and a weight is never guessed: with
      no weight the panel gives a per-gram value, not a total.
    - A plated or gold-filled mark (14K GP, 1/20 GF) is never priced.
    - The panel reports numbers. It doesn't call an offer fair or unfair.
*/

export type PanelView = "home" | "value" | "result" | "offer" | "ask" | "contact" | "book" | "save";
type Brand = "offramp" | "goldbuyer" | "goldvsbitcoin";

const PHONE = "(512) 983-5997";
const PHONE_E164 = "+15129835997";

const KARATS = [
  ["10k", "10K"], ["14k", "14K"], ["18k", "18K"], ["22k", "22K"], ["24k", "24K"], ["not-sure", "Not sure"],
] as const;
const KINDS = [
  ["ring", "Ring"], ["chain", "Chain"], ["bracelet", "Bracelet"], ["coin", "Coin"], ["dental", "Dental"], ["other", "Other"],
] as const;

type Step = "value" | "offer" | "ask" | "contact" | "book";
const STEPS: Record<Step, [string, string]> = {
  value: ["Estimate the gold in my jewelry", "Karat and weight, or a photo of the stamp. No scale? Get a value per gram."],
  offer: ["Check an offer I got", "See what share of the gold it comes to"],
  ask: ["Ask a question", "Stamps, karats, selling, and what buyers do"],
  contact: ["Talk to a person", "Call, text, send a note, or book 15 minutes"],
  book: ["Book 15 minutes", "A free call, no requirement to sell"],
};

const COPY: Record<Brand, { who: string; title: string; lead: string; order: Step[] }> = {
  offramp: {
    who: "Gold valuation · Austin, Texas",
    title: "What would you like to know?",
    lead: "Got a piece in front of you? A photo of the stamp is the fastest start.",
    order: ["value", "offer", "ask", "contact"],
  },
  goldbuyer: {
    who: "Offramp owns Gold Buyer and buys gold",
    title: "How much of your gold's value is a buyer offering?",
    lead: "Check an offer you already have, or work out what your gold holds before you walk in anywhere.",
    order: ["offer", "value", "ask", "contact"],
  },
  goldvsbitcoin: {
    who: "Offramp owns Gold vs Bitcoin and buys gold",
    title: "Ask about gold or bitcoin",
    lead: "Answers come from Offramp's published guides, with sources. We don't tell you what to own.",
    order: ["ask", "value", "contact"],
  },
};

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
interface Exchange { q: string; a: string; sources: { title: string; url: string }[] }

const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const usd2 = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const perGram = (r: Range) => (r.low.toFixed(2) === r.high.toFixed(2) ? usd2(r.low) : `${usd2(r.low)} to ${usd2(r.high)}`);
const span = (r: Range) => (Math.round(r.low) === Math.round(r.high) ? usd(r.low) : `${usd(r.low)} to ${usd(r.high)}`);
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
const STARTERS: Record<Brand, string[]> = {
  offramp: SELLER_STARTERS,
  goldbuyer: SELLER_STARTERS,
  goldvsbitcoin: ["How is the gold price set?", "What is melt value?", "What is a karat?"],
};
/** The answer engine's own wording when the guides don't cover a question. */
const isRefusal = (answer: string) => /^Our published guides don.t cover/.test(answer);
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

export function PanelClient({ brand, page, initialView, explicitView = false }: { brand: Brand; page: string; initialView: PanelView; explicitView?: boolean }) {
  const copy = COPY[brand];
  const [view, setViewRaw] = useState<PanelView>(initialView);
  // In the widget iframe (true) or opened directly as a page (false).
  const embedded = useSyncExternalStore(
    () => () => {},
    () => window.parent !== window,
    () => false
  );
  const session = useRef<string | null>(null);
  const body = useRef<HTMLDivElement>(null);

  // the piece being described
  const [karat, setKarat] = useState("");
  const [kind, setKind] = useState("");
  const [plated, setPlated] = useState(false);
  const [grams, setGrams] = useState("");
  const [unit, setUnit] = useState("g");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoB64, setPhotoB64] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState<string | null>(null);

  const [pieces, setPieces] = useState<Piece[]>([]);
  const [est, setEst] = useState<Estimate | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [offer, setOffer] = useState("");
  const [offerRes, setOfferRes] = useState<{ melt: number; pct: number; key: string } | null>(null);
  const offerBox = useRef<HTMLDivElement>(null);
  const photoSeq = useRef(0);
  const stack = useRef<PanelView[]>([]);
  const viewNow = useRef<PanelView>(initialView);
  const [notePhotos, setNotePhotos] = useState<string[]>([]);
  const [withEstimatePhotos, setWithEstimatePhotos] = useState(false);
  const [feedback, setFeedback] = useState<number | null>(null);

  const [q, setQ] = useState("");
  const [chat, setChat] = useState<Exchange[]>([]);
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

  const setView = useCallback((v: PanelView) => {
    setErr(null);
    if (v !== viewNow.current) stack.current.push(viewNow.current);
    viewNow.current = v;
    setViewRaw(v);
  }, []);
  const goBack = useCallback(() => {
    setErr(null);
    const v = stack.current.pop() ?? "home";
    viewNow.current = v;
    setViewRaw(v);
  }, []);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
    track("panel_view", { view, site: brand, page });
  }, [view, brand, page]);


  const tell = useCallback((msg: Record<string, string>) => {
    window.parent?.postMessage({ source: "offramp-panel", ...msg }, "*");
  }, []);
  const close = useCallback(() => tell({ type: "close" }), [tell]);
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const estimate = useCallback(
    async (items: Piece[]) => {
      const r = await post<Estimate>(`/api/ask/estimate?brand=${brand}`, {
        items: items.map(({ kind, karat, grams }) => ({ kind, karat, grams: grams ?? 1 })),
        sessionId: session.current ?? undefined,
        brand,
      });
      if (r.ok && r.data?.sessionId) session.current = r.data.sessionId;
      return r.ok ? r.data : null;
    },
    [brand]
  );

  // Restore the pieces from earlier in this browser session, then re-price them.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    let saved: Piece[] = [];
    try {
      const raw = JSON.parse(sessionStorage.getItem(STORE) ?? "[]") as Piece[];
      saved = Array.isArray(raw) ? raw.slice(0, 20).map((x) => ({ kind: String(x.kind), karat: String(x.karat), grams: typeof x.grams === "number" ? x.grams : null, photoB64: null })) : [];
    } catch {
      /* storage blocked or bad data: start fresh */
    }
    if (saved.length === 0) return;
    void estimate(saved).then((data) => {
      if (!data) return;
      setPieces(saved);
      setEst(data);
      if (!explicitView && stack.current.length === 0 && viewNow.current !== "ask") {
        stack.current.push(viewNow.current);
        viewNow.current = "result";
        setViewRaw("result");
      }
    });
  }, [estimate, explicitView]);
  useEffect(() => {
    if (!restored.current) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify(pieces.map(({ kind, karat, grams }) => ({ kind, karat, grams }))));
    } catch {
      /* storage blocked */
    }
  }, [pieces]);


  const onPhoto = useCallback(async (file: File | null) => {
    if (!file) return;
    setPhotoUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
    const seq = ++photoSeq.current;
    setReadNote(null);
    setPlated(false);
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
        `AI read of your photo: ${read.karatStamp ?? "a plated or gold-filled mark"}. That mark means a gold layer over another metal, so this tool won't price it as solid gold. If you read the stamp differently, pick the karat below, or send it to a person.`
      );
      return;
    }
    if (read.karat) setKarat(read.karat);
    setReadNote(
      read.karatStamp || read.karat
        ? `AI read of your photo: ${read.karatStamp ?? read.karat?.toUpperCase()}${read.kindGuess ? `, ${read.kindGuess}` : ""}. Check it matches what you see.`
        : read.looksGold
          ? "The AI couldn't read a stamp in this photo. Look inside the band or on the clasp, then pick the karat."
          : "The AI couldn't confirm gold from this photo. Look for a stamp such as 14K, 585 or 750."
    );
  }, [brand]);

  const showValue = useCallback(async () => {
    if (!karat) return setErr("Pick the karat stamped on the piece, or Not sure.");
    const g = toGrams(grams, unit);
    const next = [...pieces, { kind: kind || "other", karat, grams: g > 0 && g < 100000 ? g : null, photoB64 }];
    setBusy(true);
    setErr(null);
    const data = await estimate(next);
    setBusy(false);
    if (!data) return setErr("The live gold price isn't loading right now. Try again in a moment.");
    setPieces(next);
    setEst(data);
    setGrams("");
    setKarat("");
    setKind("");
    setPlated(false);
    setPhotoUrl(null);
    setPhotoB64(null);
    setReadNote(null);
    setSaved(false);
    track("panel_estimate", { site: brand, pieces: next.length, weighed: g > 0, karat, had_photo: Boolean(photoB64) });
    setView("result");
  }, [grams, unit, pieces, kind, karat, photoB64, estimate, setView, brand]);

  const checkOffer = useCallback(async () => {
    const g = toGrams(grams, unit);
    const o = parseFloat(offer);
    if (!karat || karat === "not-sure") return setErr("Pick the karat stamped on the piece to check an offer.");
    if (!(g > 0) || !(o > 0)) return setErr("Enter the weight and the offer in dollars.");
    setBusy(true);
    setErr(null);
    const data = await estimate([{ kind: "other", karat, grams: g, photoB64: null }]);
    setBusy(false);
    const melt = data?.items[0]?.melt.low;
    if (!melt) return setErr("The live gold price isn't loading right now. Try again in a moment.");
    setOfferRes({ melt, pct: Math.round((o / melt) * 100), key: `${karat}|${grams}|${unit}|${offer}` });
    requestAnimationFrame(() => offerBox.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    track("panel_offer_checked", { site: brand, pct_of_melt: Math.round((o / melt) * 100), karat });
  }, [grams, unit, offer, karat, estimate, brand]);

  const ask = useCallback(
    async (text: string) => {
      const t = text.trim().slice(0, 400);
      if (t.length < 3 || busy) return;
      setBusy(true);
      setErr(null);
      const r = await post<{ answer?: string; sources?: Exchange["sources"]; sessionId?: string; error?: string }>(
        "/api/ask/chat",
        { question: t, brand, sessionId: session.current ?? undefined }
      );
      setBusy(false);
      if (r.data?.sessionId) session.current = r.data.sessionId;
      if (!r.ok || !r.data?.answer) return setErr(r.data?.error ?? "Something went wrong. Try again.");
      setChat((c) => [...c, { q: t, a: r.data!.answer!, sources: r.data!.sources ?? [] }]);
      track("panel_question", { site: brand, answered: !isRefusal(r.data!.answer!), sources: (r.data!.sources ?? []).length });
      setQ("");
    },
    [brand, busy]
  );

  const save = useCallback(async () => {
    if (!EMAIL.test(email.trim())) return setErr("Enter an email address to save this under.");
    setBusy(true);
    setErr(null);
    const r = await post<{ success?: boolean; error?: string; leadId?: string; itemIds?: (string | null)[] }>(
      "/api/ask/lead",
      {
        email: email.trim(),
        consentMarketing: alsoNotes,
        sessionId: session.current,
        items: pieces.map(({ kind, karat, grams }) => ({ kind, karat, grams })),
        brand,
        page,
        company,
      }
    );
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
    // Photos are stored only now, after the person chose to save.
    pieces.forEach((p, i) => {
      const itemId = r.data?.itemIds?.[i];
      if (!p.photoB64 || !itemId || !r.data?.leadId || !session.current) return;
      void post("/api/ask/photo", { leadId: r.data.leadId, sessionId: session.current, itemId, imageBase64: p.photoB64 });
    });
  }, [email, alsoNotes, pieces, brand, page, company]);

  const sendNote = useCallback(async () => {
    if (!EMAIL.test(email.trim())) return setErr("Enter an email address so Offramp can reply.");
    const fromEstimate = withEstimatePhotos ? [...pieces.map((p) => p.photoB64), photoB64] : [];
    const photos = [...notePhotos, ...fromEstimate].filter(Boolean).slice(0, 4);
    if (!note.trim() && photos.length === 0) return setErr("Write a line about what you have, or add a photo first.");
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
    setBusy(false);
    if (!r.ok || !r.data?.success) return setErr(r.data?.error ?? "That didn't send. Try again, or call.");
    setNoteSent(true);
    track("panel_note_sent", { site: brand, reason: reason || "not given", photos: photos.length });
  }, [email, phone, reason, note, pieces, photoB64, notePhotos, withEstimatePhotos, page, brand, company]);

  const removePiece = useCallback(
    async (index: number) => {
      const next = pieces.filter((_, i) => i !== index);
      if (next.length === 0) {
        setPieces([]);
        setEst(null);
        return goBack();
      }
      setBusy(true);
      const data = await estimate(next);
      setBusy(false);
      if (!data) return setErr("The live gold price isn't loading right now. Try again in a moment.");
      setPieces(next);
      setEst(data);
    },
    [pieces, estimate, goBack]
  );
  const addNotePhotos = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const out: string[] = [];
    for (const f of Array.from(files).slice(0, 4)) {
      const b = await toJpeg(f);
      if (b) out.push(b);
    }
    setNotePhotos((cur) => [...cur, ...out].slice(0, 4));
  }, []);

  const reset = useCallback(() => {
    session.current = null;
    stack.current = [];
    setEmail("");
    setPhone("");
    setNote("");
    setReason("");
    setQ("");
    setAlsoNotes(false);
    setNotePhotos([]);
    setWithEstimatePhotos(false);
    setFeedback(null);
    setPieces([]);
    setEst(null);
    setOffer("");
    setOfferRes(null);
    setGrams("");
    setUnit("g");
    setKarat("");
    setKind("");
    setPlated(false);
    setPhotoUrl(null);
    setPhotoB64(null);
    setReadNote(null);
    setChat([]);
    setSaved(false);
    setNoteSent(false);
    setView("home");
  }, [setView]);

  const karatChips = (
    <div className="op-cs" role="group" aria-label="Karat">
      {KARATS.filter(([v]) => view !== "offer" || v !== "not-sure").map(([v, l]) => (
        <button key={v} type="button" className="op-c" aria-pressed={karat === v} onClick={() => setKarat(v)}>
          {l}
        </button>
      ))}
    </div>
  );
  const stampHelp = (
    <details className="op-help">
      <summary>Where do I look?</summary>
      Inside a ring band, on a clasp, or on the back of a pendant. 417 means 10K, 585 is 14K, 750 is 18K, 916 is 22K and 999 is
      24K. GP, GF, HGE or a fraction such as 1/20 means plated or gold filled, which this tool doesn&apos;t price. Can&apos;t read it?
      Send a photo to a person.
    </details>
  );
  const gramsField = (hint: string) => (
    <div className="op-l">
      <label htmlFor="op-weight">
        Weight <small>{hint}</small>
      </label>
      <div className="op-wt">
        <input id="op-weight" className="op-i" type="number" inputMode="decimal" min={0} step="0.01" value={grams} onChange={(e) => setGrams(e.target.value)} />
        <select className="op-i" aria-label="Unit of weight" value={unit} onChange={(e) => setUnit(e.target.value)}>
          {UNITS.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {unit !== "g" && toGrams(grams, unit) > 0 && <small>That is {toGrams(grams, unit)} grams.</small>}
      {unit === "dwt" && !grams && <small>dwt is pennyweight, the unit many shops weigh in.</small>}
    </div>
  );
  const honeypot = (
    <input className="op-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="company" value={company} onChange={(e) => setCompany(e.target.value)} />
  );
  const option = (s: Step) => (
    <button key={s} type="button" className="op-o" onClick={() => setView(s)}>
      <b>{STEPS[s][0]}</b>
      <span>{STEPS[s][1]}</span>
    </button>
  );
  // Totals cover weighed pieces only; an unweighed piece shows a per-gram value.
  const weighed = est ? pieces.map((p, i) => ({ p, r: est.items[i] })).filter((x) => x.p.grams != null && x.r) : [];
  const unweighed = est ? pieces.map((p, i) => ({ p, r: est.items[i] })).filter((x) => x.p.grams == null && x.r) : [];
  const melt = { low: weighed.reduce((t, x) => t + x.r.melt.low, 0), high: weighed.reduce((t, x) => t + x.r.melt.high, 0) };
  const unsure = weighed.some((x) => x.p.karat === "not-sure");
  const asOf = est ? new Date(est.spotAsOf).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";

  return (
    <div className="op">
      <header className="op-h">
        <div>
          <div className="op-brand">Offramp</div>
          <div className="op-who">{copy.who}</div>
        </div>
        {embedded && (
          <button type="button" className="op-x" aria-label="Close" onClick={close}>
            ×
          </button>
        )}
      </header>

      <div className="op-b" ref={body} aria-live="polite">
        {view === "home" && (
          <>
            <h1 className="op-t">{copy.title}</h1>
            <p className="op-p">{copy.lead}</p>
            {est && pieces.length > 0 && (
              <button type="button" className="op-o op-back" onClick={() => setView("result")}>
                <b>Back to your estimate</b>
                <span>{pieces.length === 1 ? "1 piece" : `${pieces.length} pieces`} from earlier</span>
              </button>
            )}
            {copy.order.map(option)}
          </>
        )}

        {view === "value" && (
          <>
            <h1 className="op-t">{pieces.length > 0 ? `Piece ${pieces.length + 1}` : "Estimate the gold in a piece"}</h1>
            <label className="op-photo">
              <b>{photoUrl ? "Use a different photo" : "Read the stamp from a photo"}</b>
              <span>Optional. The photo goes to an AI model to read the stamp. Offramp doesn&apos;t keep it unless you save.</span>
              <input className="op-file" type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0] ?? null)} />
            </label>
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="op-shot" src={photoUrl} alt="Your photo" />
            )}
            {reading && <p className="op-note">Reading your photo…</p>}
            {readNote && <p className="op-note">{readNote}</p>}
            {plated && (
              <button type="button" className="op-go op-alt" style={{ marginBottom: 14 }} onClick={() => setView("contact")}>
                Send it to a person
              </button>
            )}
            <p className="op-l" style={{ marginBottom: 0 }}>Karat stamp</p>
            {karatChips}
            {stampHelp}
            {gramsField("Leave blank for a per-gram value")}
            <button type="button" className="op-go" disabled={busy || reading} onClick={showValue}>
              {busy ? "Pricing…" : "Show my estimate"}
            </button>
            <details className="op-help" style={{ marginTop: 14 }}>
              <summary>What is it? (optional)</summary>
              <div className="op-cs" role="group" aria-label="Type of piece" style={{ marginBottom: 0 }}>
                {KINDS.map(([v, l]) => (
                  <button key={v} type="button" className="op-c" aria-pressed={kind === v} onClick={() => setKind(v)}>
                    {l}
                  </button>
                ))}
              </div>
            </details>
            <p className="op-s">Nothing is saved or sent to a person unless you choose to.</p>
          </>
        )}

        {view === "result" && est && (
          <>
            {weighed.length > 0 && (
              <>
                <p className="op-k">Gold content today</p>
                <div className="op-card">
                  <div className="op-n">{span(melt)}</div>
                  <div>
                    The gold in {weighed.length === 1 ? "it" : `${weighed.length} weighed pieces`}, at {usd(est.spot)} an ounce ({asOf})
                  </div>
                </div>
                <p className="op-p">
                  A buyer pays a share of this, never all of it: testing, refining and their margin come out. Ask any buyer what share
                  of melt they pay, then check their offer here. This is an estimate, not an offer. Testing the piece sets the real
                  number.
                  {unsure && " The range is wide because the karat isn't known yet."}
                  {pieces.some((x) => x.kind === "coin") && " A coin can be worth more than its gold, so look up the coin itself before selling it for melt."}
                </p>
              </>
            )}
            {unweighed.length > 0 && (
              <>
                <p className="op-k">{weighed.length > 0 ? "Not weighed yet" : "Gold content today, per gram"}</p>
                {unweighed.map((x, i) => (
                  <div className="op-card" key={i}>
                    <div className="op-n" style={{ fontSize: 28 }}>{perGram(x.r.melt)}</div>
                    <div>
                      per gram of {x.p.karat === "not-sure" ? "10K to 18K" : label(KARATS, x.p.karat)} gold, at {usd(est.spot)} an ounce ({asOf})
                    </div>
                  </div>
                ))}
                <p className="op-p">
                  Multiply by the weight in grams for the gold content. A kitchen scale is close enough to start. This is an estimate, not an
                  offer.
                </p>
              </>
            )}
            <ul className="op-rows">
              {pieces.map((piece, i) => (
                <li key={i}>
                  <span>
                    {label(KARATS, piece.karat)}
                    {piece.kind !== "other" ? ` ${label(KINDS, piece.kind).toLowerCase()}` : ""}
                    {piece.grams ? `, ${piece.grams} g` : ", not weighed"}
                  </span>
                  <button type="button" className="op-x2" disabled={busy} onClick={() => removePiece(i)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            {(() => {
              const toOffer = () => {
                const last = [...pieces].reverse().find((x) => x.grams != null && x.karat !== "not-sure");
                if (last) {
                  setKarat(last.karat);
                  setGrams(String(last.grams));
                  setUnit("g");
                }
                setView("offer");
              };
              const click = (action: string, go: () => void) => () => {
                track("panel_result_click", { action });
                go();
              };
              const main =
                weighed.length === 0
                  ? { text: "Add the weight", action: "add_weight", go: () => setView("value") }
                  : brand === "goldbuyer"
                    ? { text: "Check an offer against this", action: "offer", go: toOffer }
                    : { text: saved ? "Saved. See next steps" : "Save this estimate", action: "save", go: () => setView("save") };
              return (
                <>
                  <button type="button" className="op-go" onClick={click(main.action, main.go)}>{main.text}</button>
                  <div className="op-links">
                    <button type="button" onClick={click("add_piece", () => setView("value"))}>Add another piece</button>
                    {main.action !== "offer" && weighed.length > 0 && <button type="button" onClick={click("offer", toOffer)}>Check an offer</button>}
                    {main.action !== "save" && <button type="button" onClick={click("save", () => setView("save"))}>{saved ? "Saved" : "Save it"}</button>}
                  </div>
                </>
              );
            })()}
          </>
        )}

        {view === "offer" && (
          <>
            <h1 className="op-t">Check an offer</h1>
            <p className="op-p">Enter what the buyer weighed and what they offered, after any fees.</p>
            <p className="op-l" style={{ marginBottom: 0 }}>Karat stamp</p>
            {karatChips}
            {stampHelp}
            {gramsField("")}
            <label className="op-l">
              Their offer, in dollars
              <input className="op-i" type="number" inputMode="decimal" min={0} value={offer} onChange={(e) => setOffer(e.target.value)} />
            </label>
            <button type="button" className="op-go" disabled={busy} onClick={checkOffer}>
              {busy ? "Checking…" : "Check it"}
            </button>
            {offerRes && offerRes.key === `${karat}|${grams}|${unit}|${offer}` && (
              <div className="op-card" style={{ marginTop: 18 }} ref={offerBox}>
                <p className="op-k">Share of the gold content</p>
                <div className="op-n">{offerRes.pct}%</div>
                <div className="op-bar" aria-hidden="true">
                  <em style={{ left: `calc(${Math.min(100, offerRes.pct)}% - 1.5px)` }} />
                </div>
                <p className="op-s" style={{ color: "var(--ink)" }}>
                  The gold in it is worth {usd(offerRes.melt)} today.{" "}
                  {offerRes.pct > 100
                    ? "The offer is above that, so recheck the weight and karat. The piece may also carry value beyond its gold."
                    : "A buyer keeps a margin for testing and refining, so offers come in under 100%. A second quote is the easiest check."}{" "}
                  Stones and other materials add weight that isn&apos;t gold. This says nothing about whether the piece is genuine.
                </p>
              </div>
            )}
          </>
        )}

        {view === "ask" && (
          <>
            <h1 className="op-t">Ask away</h1>
            {chat.length === 0 && (
              <>
                <p className="op-p">Answered by AI from Offramp&apos;s published guides, with the source shown. Pick one, or type your own.</p>
                {chips.map((c) => (
                  <button key={c} type="button" className="op-o" disabled={busy} onClick={() => ask(c)}>
                    <b style={{ fontWeight: 400 }}>{c}</b>
                  </button>
                ))}
              </>
            )}
            {chat.map((x, i) => (
              <div key={i}>
                <p className="op-q">{x.q}</p>
                <div className="op-a">
                  <span className="op-ai">AI answer</span>
                  {x.a}
                  {x.sources.length > 0 && !isRefusal(x.a) && (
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
                {i === chat.length - 1 && feedback !== i && (
                  <div className="op-next">
                    <span className="op-s" style={{ margin: 0 }}>Did this answer it?</span>
                    <button type="button" className="op-c" onClick={() => { track("panel_answer_feedback", { site: brand, helpful: true, answered: !isRefusal(x.a) }); setFeedback(i); }}>Yes</button>
                    <button type="button" className="op-c" onClick={() => { track("panel_answer_feedback", { site: brand, helpful: false, answered: !isRefusal(x.a) }); setFeedback(i); if (!note) setNote(`My question: ${x.q}`); setView("contact"); }}>No, ask a person</button>
                  </div>
                )}
                {i === chat.length - 1 && (
                  <div className="op-next">
                    {isRefusal(x.a) && <p className="op-s" style={{ marginTop: 0 }}>For a price, the value step is quicker than a question.</p>}
                    <button type="button" className="op-c" onClick={() => setView("value")}>Value a piece</button>
                    <button type="button" className="op-c" onClick={() => setView("contact")}>Ask a person</button>
                  </div>
                )}
              </div>
            ))}
            <form
              className="op-ask"
              onSubmit={(e) => {
                e.preventDefault();
                ask(q);
              }}
            >
              <input className="op-i" type="text" maxLength={400} value={q} placeholder="Your question" aria-label="Your question" onChange={(e) => setQ(e.target.value)} />
              <button type="submit" className="op-go" disabled={busy || q.trim().length < 3}>{busy ? "…" : "Ask"}</button>
            </form>
            <p className="op-s">
              It can&apos;t predict prices or tell you what to own. It can explain what moves them, or you can work out today&apos;s value.
            </p>
          </>
        )}

        {view === "contact" && (
          <>
            <h1 className="op-t">Call or text</h1>
            <a className="op-tel" href={`tel:${PHONE_E164}`} target="_top">{PHONE}</a>
            <div className="op-two">
              <a className="op-go" href={`tel:${PHONE_E164}`} target="_top" onClick={() => track("panel_call_click", { site: brand })}>Call</a>
              <a className="op-go op-alt" href={`sms:${PHONE_E164}`} target="_top" onClick={() => track("panel_text_click", { site: brand })}>Text</a>
            </div>
            <p className="op-p">
              {brand === "offramp"
                ? "This is Offramp's line in Austin."
                : `You're contacting Offramp, the Austin gold buyer that owns ${brand === "goldbuyer" ? "Gold Buyer" : "Gold vs Bitcoin"}. This is its line.`}{" "}
              A text with a photo of the stamp works too.
            </p>
            {embedded ? (
              <button type="button" className="op-go op-alt" onClick={() => { track("panel_book_click", { site: brand }); tell({ type: "go", to: "consult" }); }}>Book 15 minutes</button>
            ) : (
              <a className="op-go op-alt" href="/consult">Book 15 minutes</a>
            )}
            <hr className="op-hr" />
            {noteSent ? (
              <p className="op-note">Sent to Offramp with your email, so a person can reply.</p>
            ) : (
              <>
                <p className="op-k">Or send a note</p>
                <label className="op-l">
                  Your email
                  <input className="op-i" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="op-l">
                  What do you have?
                  <textarea className="op-i" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <label className="op-photo">
                  <b>{notePhotos.length > 0 ? `${notePhotos.length} photo${notePhotos.length > 1 ? "s" : ""} attached. Add another` : "Add photos"}</b>
                  <span>Up to four. They go to Offramp with your note.</span>
                  <input className="op-file" type="file" accept="image/*" multiple onChange={(e) => addNotePhotos(e.target.files)} />
                </label>
                {notePhotos.length > 0 && (
                  <button type="button" className="op-x2" style={{ marginBottom: 12 }} onClick={() => setNotePhotos([])}>
                    Remove the photos
                  </button>
                )}
                {(pieces.some((x) => x.photoB64) || photoB64) && (
                  <label className="op-check">
                    <input type="checkbox" checked={withEstimatePhotos} onChange={(e) => setWithEstimatePhotos(e.target.checked)} />
                    <span>Also send the photo from my estimate.</span>
                  </label>
                )}
                <details className="op-help">
                  <summary>More details (optional)</summary>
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
                  {busy ? "Sending…" : "Send to Offramp"}
                </button>
                <p className="op-s">
                  Offramp doesn&apos;t sell your information. <a href="https://offrampgold.com/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
                </p>
              </>
            )}
          </>
        )}

        {view === "book" && (
          <>
            <h1 className="op-t">Book 15 minutes</h1>
            <p className="op-p">A free call with Michael at Offramp, in Austin or by phone. No fee, and no requirement to sell.</p>
            {embedded ? (
              <button type="button" className="op-go" onClick={() => { track("panel_book_click", { site: brand }); tell({ type: "go", to: "consult" }); }}>See open times</button>
            ) : (
              <a className="op-go" href="/consult">See open times</a>
            )}
            {pieces.length > 0 && !saved && (
              <>
                <p className="op-s">Want your estimate on file for the call? Save it first.</p>
                <button type="button" className="op-go op-alt" onClick={() => setView("save")}>Save my estimate</button>
              </>
            )}
          </>
        )}

        {view === "save" &&
          (saved ? (
            <>
              <h1 className="op-t">Saved</h1>
              <p className="op-p">Your {pieces.length === 1 ? "piece is" : "pieces are"} on file with Offramp under {email.trim()}.</p>
              <a
                className="op-go"
                href={ledgerHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open your Gold Ledger
              </a>
              <button type="button" className="op-go op-alt" onClick={() => setView("book")}>Book 15 minutes</button>
              <button type="button" className="op-go op-alt" onClick={() => setView("value")}>Add another piece</button>
              <p className="op-s">The ledger emails you a sign-in link. No password.</p>
            </>
          ) : (
            <>
              <h1 className="op-t">Save this estimate</h1>
              <p className="op-p">
                {pieces.length > 0
                  ? "Keep your pieces and today's number in one place. No password."
                  : "Value a piece first, then save it here."}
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
                <button type="button" className="op-go" onClick={() => setView("value")}>Value a piece</button>
              )}
            </>
          ))}

        {err && <p className="op-err" role="alert">{err}</p>}
      </div>

      <footer className="op-f">
        {view === "home" ? (
          <button type="button" onClick={reset} style={{ visibility: pieces.length > 0 || chat.length > 0 ? "visible" : "hidden" }}>
            Start over
          </button>
        ) : (
          <button type="button" onClick={goBack}>Back</button>
        )}
        <span>Run by Offramp</span>
        <button type="button" onClick={() => setView("contact")}>Talk to a person</button>
      </footer>
    </div>
  );
}
