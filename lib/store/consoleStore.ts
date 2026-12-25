"use client";

import "client-only";
import { createApi } from "@/lib/api";
import type { UpcauseApi } from "@/lib/api/contracts";
import { systemClock, type Clock } from "@/lib/clock";
import { createStore } from "./createStore";
import { initialUi, type UiState } from "./ui-state";

/**
 * §5.9 — the console snapshot.
 *
 * `db` is **not** in it: the mutable `Db` lives behind the seam in `lib/api/mock/**`, which is
 * import-banned outside `lib/api/index.ts`. `rev` is the version the views key off instead —
 * it bumps on every `ui` write and on every notification the api seam emits (a mutation, or
 * the engine's one-second tick). See deviations.md 2026-12-25 §22.
 */
export interface ConsoleSnapshot {
  readonly ui: UiState;
  readonly rev: number;
}

const store = createStore<ConsoleSnapshot | null>(null, null);

let instance: UpcauseApi | null = null;
let unsubscribe: (() => void) | null = null;

const bump = (): void => {
  const current = store.get();
  if (current) store.set({ ...current, rev: current.rev + 1 });
};

export const consoleStore = {
  subscribe: store.subscribe,
  getSnapshot: store.getSnapshot,

  /**
   * §5.9 / §7.3 — the whole hydration strategy. The server render and the first client render
   * both read `null` and both produce the skeleton, so there is no mismatch and no
   * `suppressHydrationWarning` below `<html>`.
   */
  getServerSnapshot: (): ConsoleSnapshot | null => null,

  /** Idempotent, so React 19 StrictMode's double-invoked mount effect cannot seed twice. */
  seedOnce(clock: Clock = systemClock): void {
    if (instance) return;
    instance = createApi(clock);
    unsubscribe = instance.subscribe(bump);
    store.set({ ui: initialUi, rev: 0 });
  },

  /** `null` until `seedOnce`. Every caller is typed against `UpcauseApi`, never an impl. */
  getApi: (): UpcauseApi | null => instance,

  setUi(patch: Partial<UiState>): void {
    const current = store.get();
    if (!current) return;
    store.set({ ui: { ...current.ui, ...patch }, rev: current.rev + 1 });
  },

  updateUi(fn: (ui: UiState) => Partial<UiState>): void {
    const current = store.get();
    if (current) consoleStore.setUi(fn(current.ui));
  },

  /** Tests only. Nothing in the app unseeds: the demo state survives every navigation. */
  reset(): void {
    unsubscribe?.();
    unsubscribe = null;
    instance = null;
    store.set(null);
  },
};
