import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

/** `""` is "no check in that slot"; `.strip i` paints it `--s4`. */
export type StripCheck = "ok" | "bad" | "slow" | "";

export interface StripProps {
  /** Oldest **first**, newest **last** — 53 §3.1 renders `cs[n - 1 - i]`. */
  readonly checks: readonly StripCheck[];
  readonly className?: string;
}

/**
 * 53 §3.1 — `strip(m)`. 14 segments for `cron`, 30 for everything else; the segment count is
 * whatever the caller passes, because `.strip i` is `flex:1` inside a fixed 126×20 box.
 *
 * `aria-hidden` is the source's: the row already names its status in the Status column.
 */
export function Strip({ checks, className }: StripProps): ReactElement {
  return (
    <span className={cx("strip", className)} aria-hidden="true">
      {checks.map((check, i) => (
        // Positional: slot `i` is the same time bucket for the life of a render.
        <i key={i} className={check} />
      ))}
    </span>
  );
}
