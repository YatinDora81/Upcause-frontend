import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

/** `""` is "no data"; the grid paints it `--s4`. */
export type UptimeDay = "ok" | "part" | "bad" | "";

export interface UptimeBarsProps {
  readonly days: readonly UptimeDay[];
  /** `.ubars` is `role="img"`; every call site in 53/54 names it (e.g. "Uptime of …, last 90 days"). */
  readonly label: string;
  /** Native tooltips, one per day, when the caller has them. See `DayBars` for the built form. */
  readonly titles?: readonly string[];
  readonly className?: string;
}

/** `.ubars` hard-codes `repeat(90,minmax(0,1fr))` in CSS, so a shorter list leaves gaps. */
export const UPTIME_DAYS = 90;

/**
 * 00 §6.2 — `.ubars`, the 90-day uptime strip. Takes already-classified days; `DayBars` is the
 * variant that classifies a `DayBar[]` against the 99.95 / 99 thresholds first.
 */
export function UptimeBars({ days, label, titles, className }: UptimeBarsProps): ReactElement {
  if (process.env.NODE_ENV !== "production" && days.length !== UPTIME_DAYS) {
    console.warn(`UptimeBars: .ubars is a fixed ${UPTIME_DAYS}-column grid, got ${days.length}.`);
  }

  return (
    <div className={cx("ubars", className)} role="img" aria-label={label}>
      {days.map((day, i) => (
        // Positional: day `i` is always the same calendar day within one render.
        <i key={i} className={day} title={titles?.[i]} />
      ))}
    </div>
  );
}
