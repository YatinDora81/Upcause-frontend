"use client";

import { useEffect, useState } from "react";
import { systemClock, type Clock, type Ms } from "@/lib/clock";
import { dur } from "@/lib/format/time";

export interface LiveDurationInput {
  /** Counting up from this instant: `dur(now - since)`. */
  readonly since?: Ms;
  /** Counting down to this instant: `dur(max(0, until - now))`. */
  readonly until?: Ms;
  /**
   * What the server renders, and what the hydrating render returns. The server has no clock,
   * so this is the only value that can be in the HTML (§7.3).
   */
  readonly ssr: string;
  readonly everyMs?: number;
  readonly clock?: Clock;
}

/**
 * The React form of the source's `live()` DOM patch (51 §7.9). The component that uses this must
 * still emit `data-since` / `data-until` on the rendered element — those attributes are the
 * documented contract.
 */
export function useLiveDuration({
  since,
  until,
  ssr,
  everyMs = 1000,
  clock = systemClock,
}: LiveDurationInput): string {
  const [text, setText] = useState(ssr);

  useEffect(() => {
    const paint = (): void => {
      const t = clock.now();
      setText(until != null ? dur(Math.max(0, until - t)) : since != null ? dur(t - since) : ssr);
    };
    paint();
    const id = window.setInterval(paint, everyMs);
    return () => window.clearInterval(id);
  }, [since, until, ssr, everyMs, clock]);

  return text;
}
