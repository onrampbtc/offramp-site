import type { MetadataRoute } from "next";

/*
  Everyone may read the public pages, assistants included. A crawler that
  finds its own name here ignores the "*" rule, so every group carries the
  same limits. /api/og stays open: it draws the pictures shown with links.
*/
const RULES = { allow: ["/", "/api/og"], disallow: ["/admin", "/api/"] };

const NAMED = [
  // Search and answers
  "Googlebot",
  "Bingbot",
  "Slurp",
  "DuckDuckBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  // Training and grounding
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ["*", ...NAMED].map((userAgent) => ({ userAgent, ...RULES })),
    sitemap: "https://offrampgold.com/sitemap.xml",
  };
}
