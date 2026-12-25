"use client";

import type { ReactElement } from "react";
import { ErrorPanel } from "@/components/feedback/ErrorPanel";
import { Button } from "@/components/kit";

export interface ConsoleErrorProps {
  /** §7.2.10 — typed `unknown`, narrowed before anything is read off it. */
  readonly error: unknown;
  readonly retry: () => void;
}

const digestOf = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null || !("digest" in error)) return undefined;
  return typeof error.digest === "string" ? error.digest : undefined;
};

/**
 * The console boundary. It replaces only the page inside `main.page`, so the sidebar, the top
 * bar and the store all stay up — hence `as="h2"` and no `full`: the shell already owns the
 * document's `<h1>`-level structure and the viewport.
 */
export default function ConsoleError({ error, retry }: ConsoleErrorProps): ReactElement {
  const digest = digestOf(error);
  const message = error instanceof Error ? error.message : undefined;

  return (
    <ErrorPanel
      as="h2"
      title="Something went wrong"
      description="This page could not be loaded. Try again — nothing you had open has been lost."
      detail={digest ?? message}
    >
      <Button label="Try again" kind="btn-f" small onClick={retry} />
    </ErrorPanel>
  );
}
