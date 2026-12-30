#!/usr/bin/env node
// Read every public page the way a visitor or a crawler does, and fail if one
// says something the business can't stand behind.
//
// Usage: node scripts/check-claims.mjs [base url]        default http://localhost:3000
//        node scripts/check-claims.mjs https://offrampgold.com
//        node scripts/check-claims.mjs --buying-open     allow the kit, payout and timing rules
//
// It checks, on every sitemap page plus the unlisted ones below:
//   1. banned phrases in visible text, JSON-LD, meta tags, alt text and labels
//   2. FAQ data that doesn't match the visible page, and JSON-LD that won't parse
//   3. broken internal links, and internal links that point at a redirect
//   4. sitemap addresses that redirect or fail
// Exit code: 0 clean, 1 problems found, 2 could not run.

const args = process.argv.slice(2);
const BUYING_OPEN = args.includes("--buying-open") || process.env.NEXT_PUBLIC_BUYING_OPEN === "1";
const BASE = (args.find((a) => /^https?:/.test(a)) ?? "http://localhost:3000").replace(/\/$/, "");
const SITE = "https://offrampgold.com";
const CONCURRENCY = 12;

// Public, but not in the sitemap.
const UNLISTED = [
  "/panel",
  "/llms.txt",
  "/manifest.webmanifest",
  "/embed/calculator.html",
  "/embed/ask-demo.html",
  "/embed/ask.js",
  "/a-page-that-does-not-exist",
];

// [name, pattern, paths where it's allowed]
const ALWAYS = [
  ["onramp", /onramp/i],
  ["beta", /\bbeta\b/i],
  ["1-833 number", /\b1?[-. (]*833[-. )]+\d{3}/],
  ["star rating", /\b[1-5](\.\d)?\s*(\/|out of)\s*5\b|\b[1-5](\.\d)?[- ]stars?\b|aggregateRating|ratingValue|reviewCount|[★⭐]/i],
  ["customer count", /\b\d[\d,]*\+?\s+(happy\s+|satisfied\s+)?(customers|sellers|clients|reviews|families)\b/i],
  ["live price", /\blive\s+(gold\s+|silver\s+|spot\s+|market\s+)*(prices?|spot|numbers?|quotes?|rates?|values?)\b/i],
  ["live or open now", /\b(live|open)\s+now\b|\bdesk\s+(is\s+)?(live|open)\b/i],
  ["em dash", /\u2014/],
  ["bitcoin", /(?<!goldvs)\b(bitcoin|btc|crypto\w*)\b/i, ["/privacy", "/terms"]],
  ["banned wording", /\bAI[- ]native\b|\bunlock the value\b|\bclutter into cash\b|\bXRF\b|\btrusted\b/i],
  ["licensing claim", /\b(we're|we are|offramp is)\s+(a\s+|fully\s+)*(licensed|registered|bonded|accredited|certified)\b/i],
  ["invented author", /\byasmine\b/i],
  ["broken character code", /(apos|quot|[lr]squo|[lr]dquo|nbsp|mdash|ndash);/],
];

const WHILE_CLOSED = [
  ["kit promise", /\b(free|prepaid|insured)[\s,]+(and\s+|insured\s+|prepaid\s+|fedex\s+|shipping\s+|mail-in\s+)*(kit|label|mailer)s?\b|\b(request|get|order) (a|your) (free )?kit\b/i],
  ["shipping or insurance promise", /\bfree\s+(insured\s+)?(shipping|returns?)\b|\$\s?25,?000|\bfully insured\b|\bwe(?:'ll| will)? insure\b/i],
  ["price lock", /\block(s|ed|ing)?\s+(in\s+)?(your|the|a|today's)\s+(price|quote|offer|rate)\b|\bprice\s+lock\b/i],
  ["payout share", /\b\d{2}\s*(%|percent)?\s*(-|\u2013|to)\s*\d{2}\s*(%|percent)\s+(share\s+)?of\s+(the\s+)?(melt|spot)|\b\d{2}\s*%\+?\s+(or more\s+)?of\s+(the\s+)?(melt|spot)|\b(we|offramp)\s+(pays?|paid)\b/i],
  ["payment method or timing", /\b(24|48)[- ](to 48[- ])?hours?\b|\bsame[- ]day\s+(pay\w*|wire|cash|offer)\b|\bpaid\s+(by|via)\s+(bank\s+)?wire\b|\bwire\s+(payment|transfer|you)\b|\bget paid (today|fast)\b/i],
];
const RULES = BUYING_OPEN ? ALWAYS : [...ALWAYS, ...WHILE_CLOSED];

// ── reading a page ────────────────────────────────────────────────────────

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "\u2013", mdash: "\u2014", rsquo: "\u2019", lsquo: "\u2018", ldquo: "\u201c", rdquo: "\u201d", hellip: "...", minus: "-", times: "x", rarr: ">", middot: "\u00b7" };
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const squash = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();

/** The words on the page, one entry per block, so a match can't span two of them. */
function visibleBlocks(html) {
  return decode(
    html
      // React puts an empty comment between two pieces of text: join them.
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<head\b[\s\S]*?<\/head>/i, " ")
      .replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/\s+/g, " ")
      .replace(/<\/?(a|b|i|em|strong|span|small|abbr|sup|sub|code|time)\b[^>]*>/gi, "")
      .replace(/<[^>]+>/g, "\n")
  )
    .split("\n")
    .map(squash)
    .filter(Boolean);
}

function attributes(html) {
  const out = [];
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const content = tag.match(/\bcontent="([^"]*)"/i);
    if (content && !/name="(viewport|next-|theme)/i.test(tag)) out.push(content[1]);
  }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (title) out.push(title[1]);
  for (const m of html.matchAll(/\s(?:alt|title|placeholder|aria-label)="([^"]+)"/gi)) out.push(m[1]);
  // A meta tag can hold a page address with the words percent-encoded.
  return out.map((s) => {
    const text = decode(s);
    try {
      return squash(decodeURIComponent(text));
    } catch {
      return squash(text);
    }
  });
}

function jsonLd(html, problems, path) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      out.push(JSON.parse(m[1]));
    } catch {
      problems.push({ rule: "JSON-LD won't parse", path, text: m[1].slice(0, 80) });
    }
  }
  return out;
}

const strings = (v) =>
  typeof v === "string" ? [squash(v)] : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...strings(x)]) : [];

function links(html, path) {
  const out = new Set();
  for (const m of html.matchAll(/<a\b[^>]*\shref="([^"]+)"/gi)) {
    let url;
    try {
      url = new URL(decode(m[1]), SITE + path);
    } catch {
      continue;
    }
    if (url.origin === SITE || url.origin === BASE) out.add(url.pathname + url.search);
  }
  return out;
}

// ── running ───────────────────────────────────────────────────────────────

const get = (path) =>
  fetch(BASE + path, { redirect: "manual", signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "check-claims" } });

async function pool(items, fn) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) await fn(queue.shift());
    })
  );
}

const started = Date.now();
const problems = [];
const status = new Map(); // path to { code, location }
const linkedFrom = new Map(); // path to the pages that link to it

let listed;
try {
  const xml = await (await get("/sitemap.xml")).text();
  listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim().replace(SITE, "") || "/");
} catch (e) {
  console.error(`Could not read ${BASE}/sitemap.xml: ${e.message}`);
  process.exit(2);
}
if (!listed.length) {
  console.error("The sitemap is empty.");
  process.exit(2);
}

await pool([...listed, ...UNLISTED], async (path) => {
  let res, body;
  try {
    res = await get(path);
    body = await res.text();
  } catch (e) {
    problems.push({ rule: "page failed", path, text: e.message });
    return;
  }
  status.set(path, { code: res.status, location: res.headers.get("location") });
  if (listed.includes(path) && res.status !== 200) {
    problems.push({ rule: "sitemap address", path, text: `${res.status} ${res.headers.get("location") ?? ""}` });
    return;
  }
  const html = /html/.test(res.headers.get("content-type") ?? "");
  const blocks = html ? visibleBlocks(body) : body.split("\n").map(squash).filter(Boolean);
  const text = blocks.join(" ");
  const data = html ? jsonLd(body, problems, path) : [];
  const pieces = html ? [...blocks, ...attributes(body), ...data.flatMap(strings)] : blocks;
  // An embedded script writes text too, so read it as source.
  if (path.startsWith("/embed/") && html) pieces.push(squash(body.replace(/<style[\s\S]*?<\/style>/gi, " ")));

  for (const [rule, pattern, allowed = []] of RULES) {
    if (allowed.includes(path)) continue;
    const seen = new Set();
    for (const piece of pieces) {
      for (const m of piece.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))) {
        const around = piece.slice(Math.max(0, m.index - 45), m.index + m[0].length + 45).trim();
        if (seen.has(around)) continue;
        seen.add(around);
        problems.push({ rule, path, text: around });
      }
    }
  }

  for (const faq of data.filter((d) => d["@type"] === "FAQPage")) {
    for (const q of faq.mainEntity ?? []) {
      for (const s of [q.name, q.acceptedAnswer?.text]) {
        if (!s || !text.includes(squash(s))) problems.push({ rule: "FAQ data not on the page", path, text: String(s).slice(0, 100) });
      }
    }
  }
  if (html) for (const to of links(body, path)) linkedFrom.set(to, [...(linkedFrom.get(to) ?? []), path]);
});

await pool([...linkedFrom.keys()].filter((p) => !status.has(p)), async (path) => {
  try {
    const res = await get(path);
    await res.body?.cancel();
    status.set(path, { code: res.status, location: res.headers.get("location") });
  } catch (e) {
    status.set(path, { code: e.message });
  }
});
for (const [path, from] of linkedFrom) {
  const s = status.get(path);
  if (!s || s.code === 200) continue;
  const redirect = s.code >= 300 && s.code < 400;
  for (const page of from) {
    if (path === "/a-page-that-does-not-exist") continue; // asked for on purpose, to read the 404 page
    problems.push({ rule: redirect ? "link to a redirect" : "broken link", path: page, text: `${path} (${s.code}${redirect ? ` to ${s.location}` : ""})` });
  }
}

// The same words in the header or footer show up on every page: list them once.
const grouped = new Map();
for (const p of problems) {
  const key = `${p.rule}\n${p.text}`;
  grouped.set(key, [...(grouped.get(key) ?? []), p.path]);
}
let last = "";
for (const [key, paths] of [...grouped].sort((a, b) => a[0].localeCompare(b[0]))) {
  const [rule, text] = key.split("\n");
  if (rule !== last) console.log(`\n${rule}`);
  last = rule;
  const where = paths.length > 4 ? `${paths.slice(0, 3).join(", ")} and ${paths.length - 3} more` : paths.join(", ");
  console.log(`  ${text}\n      on ${where}`);
}
console.log(
  `\n${grouped.size ? `${grouped.size} problems` : "Clean"}. ${listed.length} sitemap pages, ${UNLISTED.length} unlisted, ${linkedFrom.size} internal links, buying ${BUYING_OPEN ? "open" : "closed"}, ${((Date.now() - started) / 1000).toFixed(1)}s.`
);
process.exit(grouped.size ? 1 : 0);
