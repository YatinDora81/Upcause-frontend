import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

export interface WeeklyBarsProps {
  /** Twelve weeks, oldest first — `.wbars` is `repeat(12,minmax(0,1fr))` in CSS. */
  readonly values: readonly number[];
  /** Native tooltips, e.g. `"Week of Fri 2 Jan: 3"`. Positional, same length as `values`. */
  readonly titles?: readonly string[];
  readonly label?: string;
  readonly axisFrom?: string;
  readonly axisTo?: string;
  readonly className?: string;
}

export const WEEKLY_BARS = 12;

/**
 * 55 §A.3.2 — the incidents-a-week chart. One `role="img"` for the whole strip, so the twelve
 * bars are not announced one by one. `max` is floored at 1 so an all-zero chart is not a
 * division by zero; the height is a raw percentage, deliberately unrounded.
 */
export function WeeklyBars({
  values,
  titles,
  label = "Incidents per week",
  axisFrom = "12 weeks ago",
  axisTo = "this week",
  className,
}: WeeklyBarsProps): ReactElement {
  const max = Math.max(1, ...values);

  return (
    <>
      <div className={cx("wbars", className)} role="img" aria-label={label}>
        {values.map((n, i) => (
          // Positional: bar `i` is week `i`, oldest first.
          <i
            key={i}
            className={n ? "on" : ""}
            style={{ height: `${(100 * n) / max}%` }}
            title={titles?.[i]}
          />
        ))}
      </div>
      <div className="axis-row">
        <span>{axisFrom}</span>
        <span>{axisTo}</span>
      </div>
    </>
  );
}
