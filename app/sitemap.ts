import type { MetadataRoute } from "next";
import { ROUTES } from "@/lib/constants/routes";
import { SITE_ORIGIN } from "./metadata";

/**
 * Only the routes that are both public and statically known.
 *
 * `/login` is omitted on purpose: it is the same document as `/` with the auth dialog already
 * open (§3), so listing it would offer a crawler two URLs for one page. `/status/[slug]` and
 * `/ack/[id]` are omitted because there is no build-time id list and §7.2.2 forbids
 * `generateStaticParams`.
 *
 * No `lastModified`: it would need an ambient `new Date()`, which fails prerender under
 * `cacheComponents` and is an ESLint error outside the three exempt directories (§7.2.5).
 */
const PUBLIC_ROUTES: readonly { readonly path: string; readonly priority: number }[] = [
  { path: ROUTES.home, priority: 1 },
  { path: ROUTES.plans, priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map(({ path, priority }): MetadataRoute.Sitemap[number] => ({
    // `<loc>` is written out byte-for-byte and never resolved against `metadataBase`, so these
    // have to be absolute here.
    url: new URL(path, SITE_ORIGIN).href,
    changeFrequency: "monthly",
    priority,
  }));
}
