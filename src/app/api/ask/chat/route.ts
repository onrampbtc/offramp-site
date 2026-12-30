import { NextResponse } from "next/server";
import { textAnswer, isLlmConfigured, type ContextChunk } from "@/lib/ask/llm";
import { normalizeQuestion } from "@/lib/ask/normalize";
import { normalizeBrand } from "@/lib/ask";
import { houseAnswer } from "@/lib/ask/house";
import { breaksPromiseRule } from "@/lib/promises";
import { insertRow, selectRows, rpc, isSupabaseConfigured } from "@/lib/supabase";
import { addModelSpend, clientIp, crossSite, isObject, overModelBudget, str, uuid } from "@/lib/intake";

/*
  POST /api/ask/chat — the Learn skill (Phase B).
  Cache-first grounded Q&A: normalized question → answer_cache hit ($0) →
  else Postgres FTS over ask_corpus (top 6 chunks) → Haiku answer grounded
  ONLY in those chunks. Every question feeds question_log (the flywheel);
  content_gap flags what the corpus can't answer yet.

  GET /api/ask/chat — the top cached questions (suggested chips for the UI).

  What a stranger can make this route do, and what bounds it (Dec 29 2026):
  - Spend: a per-address hourly limit (per instance, best effort) and the
    daily model cap shared by every instance (overModelBudget).
  - Store: only a plain-typed question is cached. The cache key drops every
    character outside a-z and 0-9, so text in another script would be read by
    the model but leave the key of a common question unchanged, and whatever
    the model then said would be served to everyone who asks that question.
  - Show: a cached question appears as a suggested chip on all three sites
    once it is asked often enough, so chips are limited to chipSafe wording
    (no phone numbers, addresses or links).
*/

export const dynamic = "force-dynamic";

const MAX_QUESTION_CHARS = 400;
const RATE_LIMIT = 20; // per IP per hour
const RATE_WINDOW_MS = 60 * 60 * 1000;

// Haiku-tier pricing for cost bookkeeping (USD per million tokens).
const USD_PER_M_INPUT = 1;
const USD_PER_M_OUTPUT = 5;

const RESTING =
  "The AI has reached its limit for today. The Estimate tab still works, and a person can answer the rest: call or text (512) 983-5997.";

const REFUSAL =
  "Our published guides don't cover that yet, so I won't guess. For the gold in a piece, use the Estimate tab. For anything else, a person can answer: call or text (512) 983-5997.";

/**
 * What kind of reply this is, so the page doesn't have to read the wording:
 *   answered  from the guides, with sources
 *   refused   the guides don't cover it (ours, or the model saying so)
 *   resting   the daily model budget is spent
 */
type AnswerStatus = "answered" | "refused" | "resting";
const statusOf = (answer: string): AnswerStatus =>
  /guides? (don.t|do not|doesn.t) (yet )?cover|(isn.t|is not) something our (published )?guides|don.t have (any )?information in our (published )?guides|(isn.t|is not|not) covered in (what we|our)/i.test(answer) ? "refused" : "answered";

// ── simple in-memory rate limit (per server instance) ─────────────────────
const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  h.count += 1;
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (now > v.resetAt) hits.delete(k);
  }
  return h.count > RATE_LIMIT;
}

/** Printable ASCII only: what a keyboard types, and all the cache key can tell apart. */
const PLAIN = /^[\x20-\x7e]+$/;

/** Wording that is safe to show every visitor as a suggested question. */
function chipSafe(q: string): boolean {
  if (q.length < 8 || q.length > 90) return false;
  if (!/^[A-Za-z0-9 ,.'?$%\/-]+$/.test(q)) return false;
  if ((q.match(/\d/g) ?? []).length > 6) return false; // room for "14k" and "3.5 grams", not a phone number
  if (/[a-z]\.[a-z]|www|https?|\/\//i.test(q)) return false; // nothing that reads as a link
  return true;
}

/** Save a message row. A session id that isn't a real session fails the foreign key: keep the row anyway. */
async function logMessage(row: Record<string, unknown>): Promise<void> {
  const saved = await insertRow("assistant_messages", row);
  if (!saved.ok && row.session_id) await insertRow("assistant_messages", { ...row, session_id: null });
}

interface CorpusHit {
  title: string | null;
  url: string | null;
  chunk: string;
  source: string | null;
  rank: number;
}

// Tokens that carry no retrieval signal: pure numbers and quantities kill
// the strict AND-query ("how much is 3 grams of gold worth" must not demand
// a literal "3" in a chunk). Karat tokens (14k…) stay — they're content.
// Words people use to ask, which the guides rarely contain. The strict search
// needs every remaining word to appear, so leaving these in turns an ordinary
// question ("is it better to pawn or sell?") into a refusal.
const FTS_NOISE = new Set([
  "anything", "something", "any", "really", "actually", "much", "many",
  "better", "best", "good", "bad", "near", "me", "get", "go", "find", "need", "want", "know", "tell",
  "please", "like", "right", "way", "ok", "okay", "safe", "worth", "today", "now", "currently",
]);
function ftsTerms(question: string): string {
  return normalizeQuestion(question)
    .split(" ")
    .filter((t) => !/^\d+(\.\d+)?$/.test(t) && !FTS_NOISE.has(t))
    .join(" ");
}

/** FTS retrieval: strict websearch (AND) first, OR-fallback for recall. */
async function retrieve(question: string): Promise<{ chunks: CorpusHit[]; strictCount: number }> {
  const terms = ftsTerms(question) || question;
  const strict = await rpc("search_ask_corpus", { q: terms, n: 6 });
  const strictHits = (strict.data ?? []) as unknown as CorpusHit[];
  if (strictHits.length >= 4) return { chunks: strictHits, strictCount: strictHits.length };

  const orQuery = terms.split(" ").join(" or ");
  const loose = orQuery ? await rpc("search_ask_corpus", { q: orQuery, n: 6 }) : { data: [] };
  const seen = new Set(strictHits.map((c) => c.chunk));
  const merged = [
    ...strictHits,
    ...((loose.data ?? []) as unknown as CorpusHit[]).filter((c) => !seen.has(c.chunk)),
  ].slice(0, 6);
  return { chunks: merged, strictCount: strictHits.length };
}

function sourcesOf(chunks: CorpusHit[]): { title: string; url: string }[] {
  const out: { title: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const c of chunks) {
    if (!c.url || seen.has(c.url)) continue;
    seen.add(c.url);
    out.push({ title: c.title ?? c.url, url: c.url });
    if (out.length >= 3) break;
  }
  return out;
}

async function ensureSession(
  sessionId: string | null,
  request: Request,
  brand: string | null
): Promise<string | null> {
  if (sessionId) return sessionId;
  const sourceProperty = normalizeBrand(brand);
  const created = await insertRow("assistant_sessions", {
    source_property: sourceProperty,
    referrer: str(request.headers.get("referer"), 300) || null,
  });
  return created.ok && created.data?.[0] ? String(created.data[0].id) : null;
}

/*
  One index holds all three sites. A bitcoin glossary page is no source for a
  question asked on Offramp, and a page about Wisconsin only for Wisconsin.
*/
function fits(url: string | null, question: string, brand: string | null): boolean {
  if (!url) return true;
  const state = url.match(/goldbuyer\.io\/states\/([a-z-]+)/)?.[1]?.replace(/-/g, " ");
  if (state) return question.toLowerCase().includes(state);
  if (/goldvsbitcoin\.org\/(?!gold-101)/.test(url)) return brand === "goldvsbitcoin" || /\b(bitcoin|btc|money|inflation|standard|debas\w+)\b/i.test(question);
  return true;
}

interface ChatBody {
  question?: unknown;
  sessionId?: unknown;
  brand?: unknown;
}

export async function POST(request: Request) {
  if (crossSite(request)) {
    return NextResponse.json({ error: "Not allowed from another site" }, { status: 403 });
  }
  let body: ChatBody;
  try {
    body = (await request.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isObject(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (question.length < 3) {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }
  if (question.length > MAX_QUESTION_CHARS) {
    return NextResponse.json(
      { error: `Question too long (max ${MAX_QUESTION_CHARS} characters)` },
      { status: 400 }
    );
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Ask is not available right now" }, { status: 503 });
  }

  // Rate limit (service-key header bypass for the cache-priming script).
  const serviceHeader = request.headers.get("x-ask-service");
  const isService =
    Boolean(serviceHeader) && serviceHeader === process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ip = clientIp(request);
  if (!isService && rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many questions. Try again in a bit, or call or text (512) 983-5997." },
      { status: 429 }
    );
  }

  const normalized = normalizeQuestion(question);
  const brand = typeof body.brand === "string" ? normalizeBrand(body.brand) : "offramp";
  const sessionId = await ensureSession(
    uuid(body.sessionId) || null,
    request,
    typeof body.brand === "string" ? body.brand : null
  );

  // ── 0. a question about Offramp itself: a written answer, no model ──────
  const house = houseAnswer(question);
  if (house) {
    await rpc("log_question", { nq: normalized, answered: "cache", gap: false });
    await logMessage({ session_id: sessionId, role: "assistant", skill: "learn", text: house.answer, cost_cents: 0 });
    return NextResponse.json({ ...house, status: "answered" satisfies AnswerStatus, cached: true, sessionId });
  }

  // ── 1. cache hit: serve from DB at $0 ──────────────────────────────────
  const cached = await selectRows(
    "answer_cache",
    `normalized_q=eq.${encodeURIComponent(normalized)}&select=answer,sources&limit=1`
  );
  const saved = cached.ok ? (cached.data?.[0] as { answer: string; sources: unknown } | undefined) : undefined;
  // An old saved answer can promise what we don't do today. Answer again instead.
  if (saved && !breaksPromiseRule(saved.answer)) {
    const row = saved;
    await rpc("log_question", { nq: normalized, answered: "cache", gap: false });
    await logMessage({
      session_id: sessionId,
      role: "assistant",
      skill: "learn",
      text: row.answer,
      cost_cents: 0,
    });
    return NextResponse.json({
      answer: row.answer,
      status: statusOf(row.answer),
      sources: Array.isArray(row.sources) ? row.sources.filter((s: { url?: string }) => fits(s?.url ?? null, question, brand)) : [],
      cached: true,
      sessionId,
    });
  }

  // ── 2. retrieve from the corpus ────────────────────────────────────────
  const found = await retrieve(question);
  const chunks = found.chunks.filter((c) => !breaksPromiseRule(c.chunk) && fits(c.url, question, brand));
  const strictCount = Math.min(found.strictCount, chunks.length);
  const contentGap = strictCount < 2;

  await logMessage({
    session_id: sessionId,
    role: "user",
    skill: "learn",
    text: question.slice(0, MAX_QUESTION_CHARS),
  });

  // No strict (all-terms) match = off-corpus question. Refuse honestly at $0
  // rather than let OR-fallback scraps drag the model toward junk sources.
  if (strictCount === 0 || !isLlmConfigured()) {
    await rpc("log_question", { nq: normalized, answered: "refused", gap: true });
    await logMessage({
      session_id: sessionId,
      role: "assistant",
      skill: "learn",
      text: REFUSAL,
      cost_cents: 0,
    });
    return NextResponse.json({
      answer: REFUSAL,
      status: "refused" satisfies AnswerStatus,
      sources: [],
      cached: false,
      sessionId,
    });
  }

  // Past the daily model cap: say so, don't call the model. Cached answers above still work.
  if (!isService && (await overModelBudget())) {
    console.warn("chat: daily model budget reached, not calling the model");
    return NextResponse.json({ answer: RESTING, status: "resting" satisfies AnswerStatus, sources: [], cached: false, sessionId });
  }

  // ── 3. grounded answer ─────────────────────────────────────────────────
  let answer: string;
  let costCents = 0;
  try {
    const result = await textAnswer(question, chunks as ContextChunk[]);
    answer = result.answer;
    costCents =
      ((result.inputTokens * USD_PER_M_INPUT + result.outputTokens * USD_PER_M_OUTPUT) /
        1_000_000) *
      100;
  } catch {
    return NextResponse.json(
      { error: "We can't answer right now. Try again in a moment." },
      { status: 502 }
    );
  }

  if (breaksPromiseRule(answer)) answer = REFUSAL;
  const sources = statusOf(answer) === "answered" ? sourcesOf(chunks) : [];

  // Bookkeeping: flywheel log + message row; cache confident answers.
  await rpc("log_question", { nq: normalized, answered: "corpus", gap: contentGap });
  addModelSpend(costCents);
  await logMessage({
    session_id: sessionId,
    role: "assistant",
    skill: "learn",
    text: answer,
    cost_cents: Math.round(costCents * 1000) / 1000,
  });
  if (!contentGap && statusOf(answer) === "answered" && (isService || PLAIN.test(question))) {
    // Duplicate normalized_q insert just fails quietly (unique constraint) —
    // fine: first writer wins, everyone after reads the cache.
    await insertRow("answer_cache", { normalized_q: normalized, question, answer, sources });
  }

  return NextResponse.json({ answer, status: statusOf(answer), sources, cached: false, sessionId });
}

// GET — suggested-question chips: the most-asked questions that have a
// cached answer (first_asked tie-break ≈ search volume, priming inserts
// in volume order).
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ questions: [] });
  const top = await selectRows(
    "question_log",
    "select=normalized_q&order=times_asked.desc,first_asked.asc&limit=24"
  );
  const norms = (top.data ?? []).map((r) => String(r.normalized_q));
  if (norms.length === 0) return NextResponse.json({ questions: [] });
  const inList = norms.map((n) => `"${n.replace(/"/g, "")}"`).join(",");
  const cachedRows = await selectRows(
    "answer_cache",
    `select=normalized_q,question&normalized_q=in.(${encodeURIComponent(inList)})`
  );
  const byNorm = new Map(
    (cachedRows.data ?? []).map((r) => [String(r.normalized_q), String(r.question)])
  );
  const questions: string[] = [];
  for (const n of norms) {
    const q = byNorm.get(n);
    if (q && chipSafe(q)) questions.push(q);
    if (questions.length >= 4) break;
  }
  return NextResponse.json({ questions });
}
