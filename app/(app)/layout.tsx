import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import "@/styles/globals.css";
import "@/styles/app/index.css";
import { SkipLink } from "@/components/a11y";
import { ThemeScript } from "@/components/theme";
import { Toaster } from "@/features/console/overlays";
import { ConsoleSprite } from "@/features/console/sprite/ConsoleSprite";
import { fontVariables } from "../fonts";
import { appMetadata, sharedViewport } from "../metadata";

export const metadata: Metadata = appMetadata;
export const viewport: Viewport = sharedViewport;

/**
 * Root layout #2 — surface B. The second of the two documents (§1 principle 2); `(site)` is
 * the first. Both type as `LayoutProps<'/'>`, because route groups are not path segments.
 *
 * Body order is 50 §6.1's skeleton: sprite, `#root`, `#dlg`, `#toasts`, `<noscript>`. `#dlg`
 * is `DialogHost`, portaled to `document.body` from the console layout, which is why it is not
 * written out here. The skip link is ours rather than the source's — B ships no `.skip`, and
 * §4.10 makes the landmark a system property.
 *
 * No `ConsoleProvider` at this level, deliberately (§7.1.2): `/plans`, `/status/[slug]` and
 * `/ack/[id]` live under `(bare)` and must never ship the store.
 */
export default function AppLayout({ children }: LayoutProps<"/">): ReactElement {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        <SkipLink />
        <ConsoleSprite />
        {children}
        <Toaster />
        {/* 50 §6.1 — the only user-visible string in the static HTML, inline style and all. */}
        <noscript>
          <p style={{ padding: 24 }}>These pages need JavaScript.</p>
        </noscript>
      </body>
    </html>
  );
}
