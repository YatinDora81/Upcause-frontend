"use client";

import "client-only";
import { useSyncExternalStore } from "react";
import type { UpcauseApi } from "@/lib/api/contracts";
import { consoleStore, type ConsoleSnapshot } from "./consoleStore";
import { markRenderPhase } from "./permissions";
import type { UiState } from "./ui-state";

/**
 * §5.9 — `null` until `ConsoleProvider`'s mount effect seeds. Every console view body opens
 * with `const snap = useConsole(); if (!snap) return <Skeleton/>;`, which is what makes the
 * server HTML and the hydrating render identical.
 */
export function useConsole(): ConsoleSnapshot | null {
  markRenderPhase();
  return useSyncExternalStore(
    consoleStore.subscribe,
    consoleStore.getSnapshot,
    consoleStore.getServerSnapshot,
  );
}

/**
 * One field of `ui`, so a filter control does not re-render on every engine tick. `select`
 * must return a primitive or a stable reference — it runs on every snapshot read.
 */
export function useUi<T>(select: (ui: UiState) => T): T | null {
  markRenderPhase();
  return useSyncExternalStore(
    consoleStore.subscribe,
    () => {
      const snapshot = consoleStore.getSnapshot();
      return snapshot === null ? null : select(snapshot.ui);
    },
    () => null,
  );
}

/** The seam, once the store has one. Re-renders when seeding completes. */
export function useApi(): UpcauseApi | null {
  return useConsole() === null ? null : consoleStore.getApi();
}
