import type { Metadata, Viewport } from "next";
import { META_DARK } from "@/lib/theme/theme";

/** Spec 00 §2.1 — A's `<title>`, verbatim. */
export const SITE_TITLE: string = "Upcause: uptime monitoring that tells you why it broke";

/** Spec 00 §2.1 — A's `<meta name="description">`, verbatim. B ships none. */
export const SITE_DESCRIPTION: string =
  "Uptime monitoring that tells you why it broke, what it cost, and how to fix it. Failures are confirmed from three regions, explained in plain language, priced, and fixed with one click.";

/** Spec 00 §2.1 — B's `<title>` is the bare product name. */
export const APP_TITLE: string = "Upcause";

/** 52 §4.2 — `document.title = (LABEL[page] || cap(page)) + " · Upcause"`. U+00B7 MIDDLE DOT. */
export const TITLE_TEMPLATE: string = "%s · Upcause";

/**
 * The same template, applied by hand. Two documents cannot inherit it from a root layout:
 * `app/global-error.tsx` has no `metadata` export at all, and `app/not-found.tsx` is the page of
 * the layout-less `/_not-found` route.
 */
export const titled = (label: string): string => TITLE_TEMPLATE.replace("%s", label);

/**
 * The deployment origin, for `metadataBase`, `robots.txt` and `sitemap.xml` — the three places
 * that need an absolute URL. `<loc>` in a sitemap is emitted byte-for-byte **[verified]**, so a
 * relative value there is an invalid sitemap, not a resolved one.
 *
 * No hostname exists anywhere in the design, and `lib/env.ts` deliberately ships no
 * `NEXT_PUBLIC_SITE_URL`, so this re-implements Next's own `metadataBase` fallback chain
 * (`lib/metadata/resolvers/resolve-url.js`) instead of inventing a key: the platform's
 * production host, then the preview host, then the dev server. Server-side build vars, so they
 * are read by index — they are not part of the `NEXT_PUBLIC_*` contract and never reach a
 * client bundle.
 */
function resolveOrigin(): string {
  const production = process.env["VERCEL_PROJECT_PRODUCTION_URL"];
  if (production !== undefined && production !== "") return `https://${production}`;

  const preview = process.env["VERCEL_BRANCH_URL"] ?? process.env["VERCEL_URL"];
  if (preview !== undefined && preview !== "") return `https://${preview}`;

  return `http://localhost:${process.env["PORT"] ?? "3000"}`;
}

export const SITE_ORIGIN: string = resolveOrigin();

/**
 * `app/icon.svg` is file-based metadata: Next emits its `<link rel="icon">` on every document by
 * itself, and a `metadata.icons` entry alongside it would emit a *second*, competing link
 * (nextjs-16-notes §6). So there is deliberately no `icons` key here — `app/icon.svg` is the
 * single favicon, and `app/favicon.ico` is deleted so nothing outranks it.
 */
export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
};

/** `(app)`. Console pages then export `metadata = { title: LABEL[page] }` (§3 rule 6). */
export const appMetadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { template: TITLE_TEMPLATE, default: APP_TITLE },
};

/**
 * §3 rule 7 — one static `viewport` per root layout. Never `metadata.themeColor`, never
 * `generateViewport` (a streaming viewport is a build error under `cacheComponents`).
 *
 * Exactly **one** `<meta name="theme-color">`, matching both reference heads: `setTheme()`
 * rewrites that single node on toggle, so emitting the `prefers-color-scheme` pair instead
 * would leave whichever tag the toggle did not touch permanently stale.
 */
export const sharedViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: META_DARK,
  colorScheme: "dark light",
};
