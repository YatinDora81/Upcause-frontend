// Client: it ticks. The first client render still returns `ssr`, so hydration matches (§7.3).
"use client";

import type { ReactElement } from "react";
import type { Clock, Ms } from "@/lib/clock";
import { useLiveDuration } from "@/lib/hooks/useLiveDuration";

export interface LiveDurationProps {
  /** Counting up from this instant. */
  readonly since?: Ms;
  /** Counting down to this instant. */
  readonly until?: Ms;
  /**
   * What the server puts in the HTML. The server has no clock, so this is the only value it
   * can render, and the hydrating render must return the same string.
   */
  readonly ssr: string;
  readonly everyMs?: number;
  readonly clock?: Clock;
  readonly className?: string;
}

/**
 * 51 §7.9 — the React form of `live()`. `data-since` / `data-until` stay on the element: they
 * are the documented contract the old global ticker patched, and they make the value's origin
 * visible in a DOM snapshot.
 */
export function LiveDuration({
  since,
  until,
  ssr,
  everyMs,
  clock,
  className,
}: LiveDurationProps): ReactElement {
  const text = useLiveDuration({ since, until, ssr, everyMs, clock });

  return (
    <span className={className} data-since={since} data-until={until}>
      {text}
    </span>
  );
}
