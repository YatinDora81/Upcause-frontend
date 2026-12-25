"use client";

import "client-only";
import type { ReactNode } from "react";
import { createStore } from "./createStore";

/**
 * 52 §1.21 — one global dialog, one entry at a time.
 *
 * `ask()` cannot build its own body here (this is a `.ts` module, and the store must not own
 * markup), so the confirm flow is a second entry kind that `DialogHost` renders as
 * `<ConfirmDialog>`. That also keeps the promise's settle function out of the component tree.
 */
export interface DialogNodeEntry {
  readonly kind: "node";
  readonly title: string;
  readonly node: ReactNode;
  readonly wide: boolean;
  readonly keepFocus: boolean;
}

export interface DialogConfirmEntry {
  readonly kind: "confirm";
  /** 52 §1.21 — literally "Are you sure?". */
  readonly title: "Are you sure?";
  readonly text: string;
  readonly okLabel: string;
  readonly wide: false;
  readonly keepFocus: false;
  readonly settle: (confirmed: boolean) => void;
}

export type DialogEntry = DialogNodeEntry | DialogConfirmEntry;

export interface OpenDialogOptions {
  /** `dialog.wide` — 720px instead of 560px (50 §4.2). */
  readonly wide?: boolean;
  /** 52 §1.21 `keep` — re-render the open dialog without moving focus. */
  readonly keepFocus?: boolean;
}

const store = createStore<DialogEntry | null>(null, null);

/** A confirm that is being replaced or closed resolves `false`, never hangs. */
function settlePending(): void {
  const current = store.get();
  if (current?.kind === "confirm") current.settle(false);
}

export function openDlg(title: string, node: ReactNode, options: OpenDialogOptions = {}): void {
  settlePending();
  store.set({
    kind: "node",
    title,
    node,
    wide: options.wide ?? false,
    keepFocus: options.keepFocus ?? false,
  });
}

export function closeDlg(): void {
  settlePending();
  store.set(null);
}

/**
 * 52 §1.21 — `ask(text, okLabel, fn)` as a promise. Resolves `true` only from the destructive
 * button; Cancel, Escape, the backdrop and any dialog that replaces this one resolve `false`.
 */
export function ask(text: string, okLabel: string): Promise<boolean> {
  settlePending();
  return new Promise<boolean>((resolve) => {
    store.set({
      kind: "confirm",
      title: "Are you sure?",
      text,
      okLabel,
      wide: false,
      keepFocus: false,
      settle: resolve,
    });
  });
}

/** The destructive button. Closes first, so the caller's own `openDlg` can follow it. */
export function confirmDlg(): void {
  const current = store.get();
  store.set(null);
  if (current?.kind === "confirm") current.settle(true);
}

export const dialogStore = {
  subscribe: store.subscribe,
  getSnapshot: store.getSnapshot,
  getServerSnapshot: store.getServerSnapshot,
};
