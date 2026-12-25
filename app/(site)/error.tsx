"use client";

import type { ReactElement } from "react";
import { ErrorPanel } from "@/components/feedback/ErrorPanel";
import { Button } from "@/components/kit";
import { IDS } from "@/lib/a11y/ids";

export interface SiteErrorProps {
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
 * The marketing boundary. It replaces `{children}` inside `(site)/layout.tsx`, so the document,
 * the sprite and the live region all survive — but `<main id="main">` went down with the page,
 * and the layout's skip link still points at it, so this owns the landmark.
 */
export default function SiteError({ error, retry }: SiteErrorProps): ReactElement {
  const digest = digestOf(error);
  const message = error instanceof Error ? error.message : undefined;

  return (
    <main id={IDS.main}>
      <ErrorPanel
        as="h1"
        title="Something went wrong"
        description="This page could not be loaded. Try again — nothing you had open has been lost."
        detail={digest ?? message}
      >
        <Button label="Try again" kind="btn-f" small onClick={retry} />
      </ErrorPanel>
    </main>
  );
}
