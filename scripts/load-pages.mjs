// Load the published articles of all three sites into ask_corpus, so the
// answer engine can answer from what is actually on the sites.
//
// Why this exists: load-corpus.mjs read prose out of page.tsx files, which
// found almost nothing (9 passages in Dec 2026) because most guides keep
// their text in data files and components. This reads the pages as visitors
// see them: it fetches each URL from the live sitemaps and takes the text of
// the main content.
//
// Re-runnable: deletes each source's rows before reinserting.
//   site           offrampgold.com   guides, learn, blog, selling pages, FAQ
//   goldbuyer      goldbuyer.io      guides, state pages, methodology, FAQ
//   goldvsbitcoin  goldvsbitcoin.org gold 101, bitcoin 101, comparisons, podcast notes, FAQ
// (The glossary and the pricing math stay with load-corpus.mjs.)
//
// Left out on purpose:
//   - price and calculator pages: their numbers go stale, and answers must
//     never carry a current price (the model is told to point to the calculator)
//   - paragraphs that promise a kit, insurance, a price lock, a payout time
//     or a bitcoin payout: the assistant must not repeat a promise the
//     business has not confirmed. See DROP below.
//
// Usage: node scripts/load-pages.mjs            (load)
//        node scripts/load-pages.mjs --dry      (count only, write nothing)

import { loadEnv, makeRest, chunkText } from "./lib-ask.mjs";

const DRY = process.argv.includes("--dry");
const db = DRY ? null : makeRest(loadEnv());

const SITES = [
  {
    source: "site",
    origin: "https://offrampgold.com",
    keep: /^\/(guide|learn|blog|worth)\/[^/]+$|^\/(sell|sell-jewelry|sell-dental-gold|sell-coins|how-it-works|about|faq)$/,
    // Pages about turning gold into bitcoin describe a service that is not offered.
    skip: /bitcoin/,
  },
  {
    source: "goldbuyer",
    origin: "https://goldbuyer.io",
    keep: /^\/(guide|states)\/[^/]+$|^\/(methodology|faq|sell-jewelry|sell-dental-gold|sell-coins)$/,
  },
  {
    source: "goldvsbitcoin",
    origin: "https://goldvsbitcoin.org",
    keep: /^\/(gold-101|bitcoin-101|compare|podcast-notes)\/[^/]+$|^\/faq$/,
  },
];

// A paragraph that makes one of these promises is not loaded.
const DROP =
  /\b(insur\w*|prepaid|mailer|mail-?in kit|shipping kit|free kit|offramp kit|(request|get|order) (a|your) (free )?kit|free (shipping|returns?|label)|\$\s?25,?000|price[- ]lock|locked? (in )?(your |the )?price|within (24|48) hours|same[- ]day|next[- ]day|pay(s|ing)? (you |out )?(faster|sooner|slowly|quick\w*)|faster (payment|payout)s?|paid (out )?in bitcoin|bitcoin payout|payout in bitcoin|(in)?to bitcoin|for bitcoin|gold[- ]to[- ]bitcoin|onramp)\b/i;
// Lines that are page furniture, not prose: bylines, directory rows, link labels.
// Also lines that state a price as of a date: those numbers go stale.
const NOISE = /\$\d[\d,]*\.\d{2}|As of [A-Z][a-z]+ \d{1,2}, \d{4}[^.]*\$|melts at \$|min read|\(opens in a new tab\)|Find on Google Maps|Listed, not checked|License on record|On an official list|\(\d{3}\) \d{3}-\d{4}/;

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: ", ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', hellip: "...", middot: "·", times: "x", rarr: "to" };
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? " ");

/** The readable text of a page's main content, one paragraph per line. */
function mainText(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, " ");
  const main = h.match(/<main[\s\S]*?<\/main>/i) ?? h.match(/<article[\s\S]*?<\/article>/i);
  h = main ? main[0] : h;
  h = h.replace(/<(script|style|noscript|svg|nav|footer|header|form|button|select|iframe|aside|template)\b[\s\S]*?<\/\1>/gi, " ");
  h = h.replace(/<\/(td|th)>/gi, " | ").replace(/<\/(p|li|h[1-6]|tr|div|section|summary|details|dt|dd|blockquote|figcaption)>|<br\s*\/?>/gi, "\n");
  const text = decode(h.replace(/<[^>]+>/g, " "));
  const seen = new Set();
  const out = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+/g, " ").replace(/( \| )+$/, "").trim();
    if (line.length < 45 || !/[a-z] [a-z]/.test(line)) continue; // labels, buttons, crumbs
    if (DROP.test(line) || NOISE.test(line)) continue;
    if (seen.has(line)) continue; // the same sentence often appears twice (summary and body)
    seen.add(line);
    out.push(/[.!?:]$/.test(line) ? line : `${line}.`);
  }
  return out;
}

const titleOf = (html) => {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const t = h1 ? h1[1] : (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [, ""])[1];
  return decode(t.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/\s*\|.*$/, "").trim().slice(0, 140);
};

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": "offramp-corpus-loader" }, redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

async function pool(items, size, fn) {
  const results = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const mine = i++;
        results[mine] = await fn(items[mine]);
      }
    })
  );
  return results;
}

let total = 0;
for (const site of SITES) {
  const xml = await get(`${site.origin}/sitemap.xml`);
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].trim().replace(site.origin, "").replace(/\/$/, ""))
    .filter((p) => site.keep.test(p) && !(site.skip && site.skip.test(p)));
  // One at a time with a pause: a burst makes Vercel challenge this address (Dec 30 2026).
  const pages = await pool([...new Set(paths)], 1, async (path) => {
    try {
      await new Promise((r) => setTimeout(r, 350));
      const html = await get(site.origin + path);
      const lines = mainText(html);
      return { path, title: titleOf(html), lines };
    } catch (e) {
      console.warn(`  skipped ${path}: ${e.message}`);
      return null;
    }
  });
  const rows = [];
  for (const p of pages.filter(Boolean)) {
    if (p.lines.length < 3) {
      console.warn(`  thin, skipped: ${site.origin}${p.path} (${p.lines.length} paragraphs)`);
      continue;
    }
    for (const chunk of chunkText(p.lines.join("\n"), 800)) {
      rows.push({ source: site.source, title: p.title, url: site.origin + p.path, chunk });
    }
  }
  if (!DRY) {
    await db.deleteWhere("ask_corpus", `source=eq.${site.source}`);
    for (let i = 0; i < rows.length; i += 200) await db.insertBatch("ask_corpus", rows.slice(i, i + 200));
  }
  if (process.argv.includes("--sample")) {
    for (const r of rows.filter((_, i) => i % Math.ceil(rows.length / 4) === 0)) console.log(`\n--- ${r.url}\n[${r.title}]\n${r.chunk.slice(0, 520)}`);
  }
  total += rows.length;
  console.log(`${site.source}: ${pages.filter(Boolean).length} pages, ${rows.length} passages${DRY ? " (dry run)" : " loaded"}`);
}
console.log(`total: ${total}`);
