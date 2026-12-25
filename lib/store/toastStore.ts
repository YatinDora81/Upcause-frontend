"use client";

import "client-only";
import { createStore } from "./createStore";

/** 51 §6 / 52 §1.22 — `""` is the neutral tone; the dot colour is the only difference. */
export type ToastTone = "" | "ok" | "warn" | "bad";

export interface Toast {
  readonly id: number;
  readonly text: string;
  readonly tone: ToastTone;
}

/** 52 §1.22 — `setTimeout(() => t.remove(), 5200)`. */
export const TOAST_MS = 5200;

/** One stable empty array, so the SSR snapshot never changes identity (§7.3: `#toasts` is empty
 *  on the server). */
const NONE: readonly Toast[] = [];

const store = createStore<readonly Toast[]>(NONE, NONE);

let seq = 0;

/**
 * 52 §1.22 — `toast(text, tone)`. Framework-free: a plain push plus a timer, so engine and
 * store code can report without reaching for a hook. Event handlers and effects only — this
 * writes to a store that components are subscribed to.
 */
export function toast(text: string, tone: ToastTone = ""): void {
  const id = ++seq;
  store.update((list) => [...list, { id, text, tone }]);
  setTimeout(() => dismiss(id), TOAST_MS);
}

export function dismiss(id: number): void {
  store.update((list) => (list.some((t) => t.id === id) ? list.filter((t) => t.id !== id) : list));
}

export const toastStore = {
  subscribe: store.subscribe,
  getSnapshot: store.getSnapshot,
  getServerSnapshot: store.getServerSnapshot,
};
