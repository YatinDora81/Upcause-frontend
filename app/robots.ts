import type { MetadataRoute } from "next";
import { ROUTES } from "@/lib/constants/routes";
import { SITE_ORIGIN } from "./metadata";

/**
 * The console is the product behind the sign-in, not a document: §3 rule 1 names "serving an
 * authenticated shell to crawlers" as the thing the route map exists to prevent, so every
 * `(console)` root is disallowed and the prefix covers its detail routes with it.
 *
 * Left crawlable: `/` and `/login` (the marketing page, the same page with the dialog open),
 * `/plans`, and `/status/[slug]` — a public status page is published *to be* found.
 */
const DISALLOW: readonly string[] = [
  ROUTES.monitors,
  ROUTES.incidents,
  ROUTES.maintenance,
  ROUTES.onCall,
  ROUTES.integrations,
  ROUTES.statusPages,
  ROUTES.insights,
  ROUTES.assistant,
  ROUTES.settings,
  // One-shot acknowledge links. Crawling one must never be what acknowledges an incident —
  // the route is already side-effect-free on GET (§3), this keeps it out of the index too.
  "/ack/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...DISALLOW] },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
