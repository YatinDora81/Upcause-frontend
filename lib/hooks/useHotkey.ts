"use client";

import { useEventListener, type ListenerTarget } from "./useEventListener";

export interface HotkeyOptions {
  /** Require Ctrl **or** Meta, matching the source's `e.ctrlKey || e.metaKey` test. */
  readonly mod?: boolean;
  readonly preventDefault?: boolean;
  readonly enabled?: boolean;
  /** Defaults to `"document"`, where the console's keydown router lives. */
  readonly target?: ListenerTarget;
}

/**
 * One keyboard shortcut. `key` is compared case-insensitively against `KeyboardEvent.key`,
 * so `useHotkey("k", …, { mod: true, preventDefault: true })` is the palette's ⌘K / Ctrl+K.
 */
export function useHotkey(
  key: string,
  handler: (event: KeyboardEvent) => void,
  options: HotkeyOptions = {},
): void {
  const { mod = false, preventDefault = false, enabled = true, target = "document" } = options;
  const wanted = key.toLowerCase();

  useEventListener(
    "keydown",
    (event) => {
      if (event.key.toLowerCase() !== wanted) return;
      if (mod !== (event.ctrlKey || event.metaKey)) return;
      if (preventDefault) event.preventDefault();
      handler(event);
    },
    { target, enabled },
  );
}
