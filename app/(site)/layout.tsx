import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import "@/styles/globals.css";
import "@/styles/site/index.css";
import { LiveRegion, SkipLink } from "@/components/a11y";
import { ThemeScript } from "@/components/theme";
import { AuthProvider } from "@/features/auth";
import { Dock, SiteFooter, SiteNav } from "@/features/site/chrome";
import { SiteSprite } from "@/features/site/sprite/SiteSprite";
import { fontVariables } from "../fonts";
import { sharedViewport, siteMetadata } from "../metadata";

export const metadata: Metadata = siteMetadata;
export const viewport: Viewport = sharedViewport;

/**
 * Root layout #1 — surface A.
 *
 * There are **two** root layouts, one per route group, each owning its own `<html>`/`<body>`
 * (§1 principle 2): the two surfaces share 71 class names on different geometry and ship two
 * different sprites, so the two stylesheets must never meet in one document. Crossing between
 * them is a hard navigation, which is what the source already does.
 *
 * `suppressHydrationWarning` belongs on `<html>` and nowhere else (§7.3) — `ThemeScript`
 * rewrites `data-theme`, `data-hero` and `class` before React ever sees the document.
 * `data-scroll-behavior="smooth"` is required in Next 16, which no longer overrides a global
 * smooth scroll on router navigations (§4.5).
 *
 * Body order is the source's (20 §1, 23 §6–7): skip link, live region, sprite, `header.nav`,
 * `<main id="main">` — which the page owns, not the layout — then `footer.foot` and
 * `div.dock#dock` as its siblings. `AuthProvider` + `AuthDialog` are stream E's addition.
 */
export default function SiteLayout({ children }: LayoutProps<"/">): ReactElement {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript hero="pixel" />
      </head>
      <body>
        <SkipLink />
        <LiveRegion>
          {/* Mounts the account dialog and the two document-level openers every "Log in" link
              and both start forms depend on. Without it the links navigate and the forms fall
              through to their own not-connected branch. */}
          <AuthProvider>
            <SiteSprite />
            <SiteNav />
            {children}
            <SiteFooter />
            <Dock />
          </AuthProvider>
        </LiveRegion>
      </body>
    </html>
  );
}
