"use client";

import { useInterval } from "@/lib/hooks/useInterval";
import { consoleStore } from "@/lib/store/consoleStore";

/** 51 §7.9 / 52 §8 — `setInterval(tick, 1000)`. */
const TICK_MS = 1000;

/**
 * The view half of the source's `tick()`.
 *
 * The engine half — advancing an unanswered escalation to its next step — lives behind the seam
 * and self-starts on the store's `subscribe()`, so this component owns only `ui.n`, the counter
 * 51 §3 declares and 51 §7.9 uses as the repaint cadence. `live()`, the other half of that
 * function, is `useLiveDuration` in each component that shows a running duration.
 *
 * Renders nothing and mounts once, in `(app)/(console)/layout.tsx`; `useInterval` clears the
 * timer on unmount, so a navigation to a `(bare)` page leaves nothing running.
 */
export function SimulationClock(): null {
  useInterval(() => {
    consoleStore.updateUi((ui) => ({ n: ui.n + 1 }));
  }, TICK_MS);

  return null;
}
