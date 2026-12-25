"use client";

import { useEffect, useRef } from "react";

type AnyEventMap = WindowEventMap & DocumentEventMap & HTMLElementEventMap;

/**
 * `"window"` / `"document"` are resolved inside the effect, never during render — a
 * `"use client"` module still renders on the server, where neither global exists.
 */
export type ListenerTarget = EventTarget | "window" | "document" | null;

export interface EventListenerOptions {
  readonly target?: ListenerTarget;
  /** The signup-on-start opener needs capture, so it can `stopPropagation` the page form (31 §3.5). */
  readonly capture?: boolean;
  readonly passive?: boolean;
  readonly enabled?: boolean;
}

/**
 * Adds one listener for the life of the effect, with a stable handler ref so a new inline
 * closure on every render does not detach and reattach the listener.
 */
export function useEventListener<K extends keyof AnyEventMap>(
  type: K,
  handler: (event: AnyEventMap[K]) => void,
  options: EventListenerOptions = {},
): void {
  const { target = "window", capture = false, passive, enabled = true } = options;
  const saved = useRef(handler);

  useEffect(() => {
    saved.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;
    const node = target === "window" ? window : target === "document" ? document : target;
    if (!node) return;

    // The DOM hands us a bare `Event`; `type` is the key that pins it to AnyEventMap[K].
    const listener = (event: Event): void => saved.current(event as AnyEventMap[K]);
    node.addEventListener(type, listener, { capture, passive });
    return () => node.removeEventListener(type, listener, { capture });
  }, [type, target, capture, passive, enabled]);
}
