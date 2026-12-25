"use client";

import { useEffect, useState, type RefObject } from "react";

export interface IntersectionOptions {
  readonly root?: Element | null;
  readonly rootMargin?: string;
  readonly threshold?: number | readonly number[];
  readonly enabled?: boolean;
  /** Stop observing after the first intersection — the autoplay latch the source calls `seen`. */
  readonly once?: boolean;
}

/**
 * `true` while the element intersects. `false` when `IntersectionObserver` is missing, which is
 * the source's progressive-enhancement default (31 §2.2: the dock then simply never shows).
 */
export function useIntersection<T extends Element>(
  ref: RefObject<T | null>,
  options: IntersectionOptions = {},
): boolean {
  const { root = null, rootMargin, threshold, enabled = true, once = false } = options;
  const [intersecting, setIntersecting] = useState(false);
  const thresholdKey = Array.isArray(threshold) ? threshold.join(",") : String(threshold);

  useEffect(() => {
    const node = ref.current;
    if (!enabled || !node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        setIntersecting(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { root, rootMargin, threshold: threshold as number | number[] | undefined },
    );

    observer.observe(node);
    return () => observer.disconnect();
    // `thresholdKey` stands in for the array identity of `threshold`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, root, rootMargin, thresholdKey, enabled, once]);

  return intersecting;
}
