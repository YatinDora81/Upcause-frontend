"use client";

import { useEffect, useRef } from "react";

/**
 * `setInterval` with a stable callback: changing `callback` does not restart the timer, so the
 * console's 1 s tick keeps its phase across re-renders. `null` pauses it.
 */
export function useInterval(callback: () => void, delayMs: number | null): void {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delayMs === null) return;
    const id = window.setInterval(() => saved.current(), delayMs);
    return () => window.clearInterval(id);
  }, [delayMs]);
}
