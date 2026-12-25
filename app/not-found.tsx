import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import "@/styles/globals.css";
import { LinkButton } from "@/components/kit";
import { ErrorPanel } from "@/components/feedback/ErrorPanel";
import { ThemeScript } from "@/components/theme";
import { ROUTES } from "@/lib/constants/routes";
import { fontVariables } from "./fonts";
import { SITE_ORIGIN, sharedViewport, titled } from "./metadata";

/**
 * The root 404 (§3, "unknown URL" row) — a real HTTP 404 for `/pricingg`, server-only and
 * `<Link>`-only, because this file ships with **every** route.
 *
 * It does **not** render `<html>`/`<body>`, against §2's note. Next mounts it as the *page* of
 * the layout-less `/_not-found` route and, finding no `app/layout.tsx`, injects its own
 * `<html><body>` default layout; the same component is also the not-found boundary *inside*
 * `(site)`. Owning a second `<html>` would nest one document in another in both cases.
 * See deviations 2026-12-25 §16.
 *
 * Because that injected `<html>` is bare, the three things a root layout would have supplied are
 * supplied here instead: `lang`, the `next/font` variables and the pre-paint theme script.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: titled("Page not found"),
  // A 404 body is not a page: never index it, but let a crawler follow its way out.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = sharedViewport;

/** 52 §4.3 `VIEWS.missing` — both strings verbatim. */
const TITLE = "Nothing lives at this address";
const DESCRIPTION = "It may have been deleted, or the link is wrong.";

export default function NotFound(): ReactElement {
  return (
    <div lang="en" className={fontVariables}>
      <ThemeScript />
      <ErrorPanel full as="h1" title={TITLE} description={DESCRIPTION}>
        <LinkButton href={ROUTES.home} label="Go to the homepage" kind="btn-f" small />
        <LinkButton href={ROUTES.monitors} label="Back to monitors" small />
      </ErrorPanel>
    </div>
  );
}
