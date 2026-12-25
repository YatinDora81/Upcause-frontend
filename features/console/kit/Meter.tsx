import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { vars } from "@/lib/css-vars";

export interface MeterProps {
  /** A CSS length or percentage, e.g. `"72%"` — the fill reads it as `--w` (00 §6.2). */
  readonly value: string;
  /** Names the bar for assistive tech; the source leaves it unnamed. */
  readonly label?: string;
  readonly className?: string;
}

/** 00 §6.2 / 55 §C.7 — `.bar` is the track, the `<i>` is the fill and `--w` is its width. */
export function Meter({ value, label, className }: MeterProps): ReactElement {
  return (
    <div
      className={cx("bar", className)}
      role={label === undefined ? undefined : "img"}
      aria-label={label}
    >
      <i style={vars({ "--w": value })} />
    </div>
  );
}
