"use client";

import type { ReactElement } from "react";
import "@/styles/globals.css";
import { Button } from "@/components/kit";
import { ErrorPanel } from "@/components/feedback/ErrorPanel";
import { ThemeScript } from "@/components/theme";
import { META_DARK } from "@/lib/theme/theme";
import { fontVariables } from "./fonts";
import { titled } from "./metadata";

export interface GlobalErrorProps {
  /** §7.2.10 — typed `unknown`, narrowed before anything is read off it. */
  readonly error: unknown;
  /** Stable in 16.3. Re-renders *and* refetches, unlike `reset()`. */
  readonly retry: () => void;
}

const digestOf = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null || !("digest" in error)) return undefined;
  return typeof error.digest === "string" ? error.digest : undefined;
};

/**
 * The last boundary: it replaces the whole document when a root layout itself throws, so it owns
 * `<html>`/`<body>`, cannot export `metadata`, and titles itself with React's `<title>`
 * (§7.2.10). Next strips the injected layout for this route **and** emits no default
 * `charset`/`viewport` meta for it, so both are written out by hand — verbatim from 00 §2.1.
 *
 * `globals.css` is imported here rather than inherited: the layout that would normally import it
 * is exactly the thing that just failed.
 */
export default function GlobalError({ error, retry }: GlobalErrorProps): ReactElement {
  const digest = digestOf(error);
  const message = error instanceof Error ? error.message : undefined;

  return (
    <html lang="en" id="__next_error__" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* charset has to stay first; the theme script only has to beat the stylesheet (§4.5). */}
        <meta charSet="utf-8" />
        <ThemeScript />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{titled("Something went wrong")}</title>
        <meta name="theme-color" content={META_DARK} />
        <meta name="color-scheme" content="dark light" />
      </head>
      <body className={fontVariables}>
        <ErrorPanel
          full
          as="h1"
          title="Something went wrong"
          description="This page could not be loaded. Try again — nothing you had open has been lost."
          detail={digest ?? message}
        >
          <Button label="Try again" kind="btn-f" small onClick={retry} />
        </ErrorPanel>
      </body>
    </html>
  );
}
