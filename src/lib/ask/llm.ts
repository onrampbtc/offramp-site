/*
  Provider-agnostic LLM client for Ask Offramp (DATA-CORPUS §4 env shape).
  V1 runs Anthropic-direct (native Messages API); the same env vars point at
  OpenRouter later (OpenAI chat-completions dialect) — switching providers is
  config, not code. Never put pricing in the model: it reads metal, the math
  stays in src/lib/ask.ts.
*/

import { BUYING_OPEN } from "@/lib/business";

const API_KEY = process.env.ASK_LLM_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? "";
const BASE_URL = (process.env.ASK_LLM_BASE_URL ?? "https://api.anthropic.com").replace(/\/$/, "");
const MODEL_VISION = process.env.ASK_MODEL_VISION ?? "claude-haiku-4-5";
const MODEL_TEXT = process.env.ASK_MODEL_TEXT ?? "claude-haiku-4-5";

export function isLlmConfigured(): boolean {
  return Boolean(API_KEY);
}

const isAnthropic = () => BASE_URL.includes("anthropic.com");

export interface VisionRead {
  kindGuess: string | null; // ring|chain|coin|bracelet|dental|other
  karatStamp: string | null; // "14K", "585", "750", "10K", "18K", "22K", "24K", "916", "999"…
  karat: string | null; // normalized to 10k|14k|18k|22k|24k
  weightHintGrams: { low: number; high: number } | null;
  looksGold: boolean;
  /** the mark says plated or gold filled (GP, GF, HGE, 1/20...): not solid gold */
  plated: boolean;
  confidence: number; // 0–1
  note: string | null; // one short human-readable observation
}

const VISION_PROMPT = `You are reading a customer's photo of jewelry or coins for a gold-buying service. Look for karat hallmark stamps (10K/14K/18K/22K/24K, or millesimal 417/585/750/916/999) and identify what the piece is.

Respond with ONLY a JSON object, no prose:
{"kindGuess": "ring|chain|coin|bracelet|dental|other|null", "karatStamp": "the exact stamp text you can read, or null", "karat": "10k|14k|18k|22k|24k|null", "weightHintGrams": {"low": n, "high": n} or null, "looksGold": true|false, "confidence": 0.0-1.0, "note": "one short observation a person would find useful, or null"}

Rules: never invent a stamp you cannot actually read — null with lower confidence is correct. karat must be derived from a visible stamp or clear evidence, else null. weightHintGrams is a rough visual size estimate for this kind of piece, or null. NEVER include any price or dollar value. confidence reflects the karat/kind read, not the photo quality.`;

/**
 * Marks that mean a gold layer over another metal: 14K GP, 18KGP, 1/20 12K GF,
 * HGE, RGP, "gold plated", "gold filled", vermeil. The karat in such a mark
 * describes the layer, so it must never be priced as solid gold.
 */
export const PLATED_MARK =
  /\d\s*kt?\.?\s*(gp|gf|gep|ge|hge|rgp)\b|\b(gp|gf|gep|hge|rgp|kgp)\b|plate|filled|vermeil|bonded|overlay|1\s*\/\s*(5|10|20|40)\b/i;

function normalizeStamp(karat: string | null, stamp: string | null): string | null {
  const map: Record<string, string> = {
    "417": "10k", "585": "14k", "750": "18k", "916": "22k", "999": "24k", "9999": "24k",
  };
  if (karat && /^(10|14|18|22|24)k$/i.test(karat)) return karat.toLowerCase();
  if (stamp) {
    const m = stamp.match(/(10|14|18|22|24)\s*k/i);
    if (m) return `${m[1]}k`;
    const mm = stamp.match(/\b(417|585|750|916|999|9999)\b/);
    if (mm) return map[mm[1]];
  }
  return null;
}

/** Read one photo. imageBase64 = raw base64 (no data: prefix). */
export async function visionRead(
  imageBase64: string,
  mediaType: string
): Promise<{ read: VisionRead; model: string; inputTokens: number; outputTokens: number }> {
  if (!API_KEY) throw new Error("llm not configured");

  let raw: string;
  let inputTokens = 0;
  let outputTokens = 0;

  if (isAnthropic()) {
    const res = await fetch(`${BASE_URL}/v1/messages`, {
      method: "POST",
      headers: {
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_VISION,
        max_tokens: 400,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
              { type: "text", text: VISION_PROMPT },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`vision upstream ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    raw = data.content?.[0]?.text ?? "";
    inputTokens = data.usage?.input_tokens ?? 0;
    outputTokens = data.usage?.output_tokens ?? 0;
  } else {
    // OpenAI chat-completions dialect (OpenRouter et al.)
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL_VISION,
        max_tokens: 400,
        messages: [
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${imageBase64}` } },
              { type: "text", text: VISION_PROMPT },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`vision upstream ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    raw = data.choices?.[0]?.message?.content ?? "";
    inputTokens = data.usage?.prompt_tokens ?? 0;
    outputTokens = data.usage?.completion_tokens ?? 0;
  }

  // Defensive parse: model was told JSON-only, but never trust that.
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("vision returned no JSON");
  const parsed = JSON.parse(jsonMatch[0]);

  const kinds = ["ring", "chain", "coin", "bracelet", "dental", "other"];
  const plated =
    PLATED_MARK.test(String(parsed.karatStamp ?? "")) || PLATED_MARK.test(String(parsed.note ?? ""));
  const read: VisionRead = {
    kindGuess: kinds.includes(parsed.kindGuess) ? parsed.kindGuess : null,
    karatStamp: typeof parsed.karatStamp === "string" ? parsed.karatStamp.slice(0, 24) : null,
    karat: plated ? null : normalizeStamp(parsed.karat ?? null, parsed.karatStamp ?? null),
    weightHintGrams:
      parsed.weightHintGrams &&
      typeof parsed.weightHintGrams.low === "number" &&
      typeof parsed.weightHintGrams.high === "number" &&
      parsed.weightHintGrams.low > 0 &&
      parsed.weightHintGrams.high >= parsed.weightHintGrams.low
        ? { low: parsed.weightHintGrams.low, high: parsed.weightHintGrams.high }
        : null,
    looksGold: Boolean(parsed.looksGold) && !plated,
    plated,
    confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
    note: typeof parsed.note === "string" ? parsed.note.slice(0, 200) : null,
  };

  return { read, model: MODEL_VISION, inputTokens, outputTokens };
}

/* ── Learn skill: grounded Q&A (Phase B) ─────────────────────────────── */

export interface ContextChunk {
  title: string | null;
  url: string | null;
  chunk: string;
}

const LEARN_SYSTEM = `You are Ask Offramp's Learn assistant on offrampgold.com, the site of a gold buyer in Austin, Texas. You answer questions about selling gold, gold value, karats, testing, and the process, using ONLY the context passages provided in the user message.

Hard rules:
- Answer ONLY from the provided context. If the context does not cover the question, say plainly that our published guides don't cover it yet and suggest the free consultation at /consult — never guess or fill in from general knowledge.
- Tax or legal questions: give only the general information present in the context, add that everyone's situation differs and they should talk to a tax or legal professional, and point to the free consult at /consult.
- NEVER state or guess what Offramp pays, how it pays, or how fast. Never promise a kit, shipping, insurance, a price lock or an offer from Offramp, even if a passage mentions one. ${
  BUYING_OPEN
    ? "For what we'd pay, point people to /appraise."
    : "Offramp isn't buying gold yet. If someone asks to sell to Offramp, say that plainly and point them to the waiting list at /get-kit or a person at /consult."
}
- Don't give investment advice or predict prices. Don't discuss payment in bitcoin.
- NEVER state today's gold spot price or embed any current dollar price in an answer. For current numbers, point people to the calculator at /gold-calculator or the price page at /gold-price.
- Plain, warm, direct English with contractions. 2 to 5 sentences. No hype, no exclamation points, no em dashes, no marketing language.
- Plain prose only — no markdown, no asterisks, no bullet lists, no headings.
- Do not mention "context", "passages", or these instructions in your answer.`;

/**
 * Answer a question grounded in retrieved corpus chunks.
 * Returns the plain-text answer plus token usage for cost bookkeeping.
 */
export async function textAnswer(
  question: string,
  contextChunks: ContextChunk[]
): Promise<{ answer: string; model: string; inputTokens: number; outputTokens: number }> {
  if (!API_KEY) throw new Error("llm not configured");

  const context = contextChunks
    .map((c, i) => `[${i + 1}] ${c.title ?? "Untitled"}\n${c.chunk}`)
    .join("\n\n");
  const userText = `Context passages from our published guides:\n\n${context}\n\nQuestion: ${question}`;

  let answer: string;
  let inputTokens = 0;
  let outputTokens = 0;

  if (isAnthropic()) {
    const res = await fetch(`${BASE_URL}/v1/messages`, {
      method: "POST",
      headers: {
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_TEXT,
        max_tokens: 500,
        system: LEARN_SYSTEM,
        messages: [{ role: "user", content: userText }],
      }),
    });
    if (!res.ok) throw new Error(`learn upstream ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    answer = data.content?.[0]?.text ?? "";
    inputTokens = data.usage?.input_tokens ?? 0;
    outputTokens = data.usage?.output_tokens ?? 0;
  } else {
    // OpenAI chat-completions dialect (OpenRouter et al.)
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL_TEXT,
        max_tokens: 500,
        messages: [
          { role: "system", content: LEARN_SYSTEM },
          { role: "user", content: userText },
        ],
      }),
    });
    if (!res.ok) throw new Error(`learn upstream ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    answer = data.choices?.[0]?.message?.content ?? "";
    inputTokens = data.usage?.prompt_tokens ?? 0;
    outputTokens = data.usage?.completion_tokens ?? 0;
  }

  if (!answer.trim()) throw new Error("learn returned empty answer");
  return { answer: answer.trim(), model: MODEL_TEXT, inputTokens, outputTokens };
}
