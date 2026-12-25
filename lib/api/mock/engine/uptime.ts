/**
 * 51 §7.12 — downtime, uptime and the 90-day strip.
 *
 * `dayBars` returns **data**: one `{ from, uptime }` per day, oldest → newest. The source built
 * `<i class="ok|part|bad" title="…">` strings; the 99.95 / 99 thresholds and the title copy are
 * `features/console/kit/DayBars.tsx`'s business (§5.8).
 */

import type { Ms } from "@/lib/clock";
import { DAY } from "@/lib/format/time";
import type { DayBar } from "../../contracts/check";
import type { Monitor } from "../../contracts/monitor";
import { localMidnight } from "./oncall";

/** Warnings contribute **zero** downtime. An open outage has `to === Infinity`, so it clamps. */
export const downMs = (m: Monitor, from: Ms, to: Ms): number =>
  m.outages.reduce(
    (s, o) =>
      s + (o.sev === "warning" ? 0 : Math.max(0, Math.min(o.to, to) - Math.max(o.from, from))),
    0,
  );

/**
 * Aggregated across monitors. A monitor is not penalised for time before it existed, `pending`
 * monitors are excluded entirely, and a zero span returns `null` → the view renders `"—"`.
 */
export const upPct = (ms: readonly Monitor[], from: Ms, to: Ms): number | null => {
  let span = 0;
  let down = 0;
  ms.forEach((m) => {
    const f = Math.max(from, m.created);
    if (to > f && m.status !== "pending") {
      span += to - f;
      down += downMs(m, f, to);
    }
  });
  return span ? 100 * (1 - down / span) : null;
};

export const uptime = (m: Monitor, days: number, now: Ms): number | null =>
  upPct([m], now - days * DAY, now);

/** Exactly 90 entries, oldest → newest, anchored to local midnight today. */
export function dayBars(ms: readonly Monitor[], now: Ms, tz: string): DayBar[] {
  const d0 = localMidnight(now, tz);
  return Array.from({ length: 90 }, (_, i) => {
    const from = d0 - (89 - i) * DAY;
    return { from, uptime: upPct(ms, from, Math.min(from + DAY, now)) };
  });
}
