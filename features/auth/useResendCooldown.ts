"use client";

import { useCallback, useState } from "react";
import { useInterval } from "@/lib/hooks/useInterval";
import { resendLabel } from "./strings";

/** 40 §4.10 — `cool(30)`. Thirty seconds, every time. */
export const RESEND_SECONDS = 30;

export interface ResendCooldown {
  /** `"Send a new code in 0:30"` … `"0:01"`, then `"Send a new code"` again. */
  readonly label: string;
  /** Drives `:disabled`, which is also what `.auth-link:disabled` paints with tabular nums. */
  readonly waiting: boolean;
  readonly start: () => void;
  readonly stop: () => void;
}

/**
 * The resend cooldown.
 *
 * The source paints once immediately and then every second, so the first label the visitor ever
 * sees is `0:30` and the button comes back exactly 30 s later. Setting the count and letting
 * `useInterval` run while it is positive reproduces that without an extra tick: the delay only
 * changes on the 0 ↔ 30 edges, and `useInterval` keeps its phase while the delay is unchanged,
 * so a re-render mid-countdown does not restart the second.
 *
 * No wall clock is read (§1.4): this is a count of ticks, not a deadline, which is also why it
 * cannot drift into a hydration mismatch — it starts at 0 on the server and on first paint.
 */
export function useResendCooldown(): ResendCooldown {
  const [left, setLeft] = useState(0);

  useInterval(() => setLeft((n) => (n > 0 ? n - 1 : 0)), left > 0 ? 1000 : null);

  const start = useCallback(() => setLeft(RESEND_SECONDS), []);
  const stop = useCallback(() => setLeft(0), []);

  return { label: resendLabel(left), waiting: left > 0, start, stop };
}
