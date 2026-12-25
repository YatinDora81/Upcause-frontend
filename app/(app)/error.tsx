"use client";

import type { ReactElement } from "react";
import { ErrorPanel } from "@/components/feedback/ErrorPanel";
import { Button } from "@/components/kit";
import { IDS } from "@/lib/a11y/ids";

export interface AppErrorProps {
  /** §7.2.10 — typed `unknown`, narrowed before anything is read off it. */
  readonly error: unknown;
  readonly retry: () => void;
}

const digestOf = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null || !("digest" in error)) return undefined;
  return typeof error.digest === "string" ? error.digest : undefined;
};

/**
 * The boundary for everything under `(app)` that the console's own `error.tsx` did not catch —
 * a `(bare)` page, or the console layout itself. There is no shell left above it, so the panel
 * takes the viewport and owns the `#main` landmark the root layout's skip link points at.
 */
export default function AppError({ error, retry }: AppErrorProps): ReactElement {
  const digest = digestOf(error);
  const message = error instanceof Error ? error.message : undefined;

  return (
    <main id={IDS.main}>
      <ErrorPanel
        full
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
