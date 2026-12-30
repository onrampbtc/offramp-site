import type { MetadataRoute } from "next";
import { ROUTES, SITE } from "@/lib/routes";

// Dates come from src/lib/routes.ts: when a page's words last changed, not
// when the sitemap was asked for.
export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({
    url: r.path === "/" ? SITE : `${SITE}${r.path}`,
    lastModified: r.updated,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
