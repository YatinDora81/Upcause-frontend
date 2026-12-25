import type { ReactElement } from "react";
import type { Beat } from "@/lib/api/contracts/check";
import type { Ms } from "@/lib/clock";
import { cx } from "@/lib/cx";
import { dayS } from "@/lib/format/time";

export interface BeatsProps {
  /** Six check-ins, **oldest → newest** (`beats(m, 6).reverse()`). The seventh `<li>` is "next". */
  readonly beats: readonly Beat[];
  readonly timeZone: string;
  readonly className?: string;
}

/** `dayS()` is `"Fri 2 Jan"`; the source's label is the weekday abbreviation alone. */
const weekday = (at: Ms, timeZone: string): string => dayS(at, timeZone).split(" ")[0] ?? "";

/** 53 §6.7 — `""` received, `miss` failed, `due` not yet (the hollow ring). */
const beatClass = (beat: Beat): string => (beat.none ? "due" : beat.ok ? "" : "miss");

/**
 * 53 §6.7 / 50 §3.13 — the cron heartbeat row. `.beats` is a hard-coded 7-column grid and each
 * dot masks the dashed connector with `0 0 0 4px var(--card)`, so this only reads correctly on
 * a `var(--card)` background — never inside `.well` or on the page background.
 */
export function Beats({ beats, timeZone, className }: BeatsProps): ReactElement {
  return (
    <ol className={cx("beats", className)}>
      {beats.map((beat) => (
        <li key={beat.at} className={beatClass(beat)}>
          {weekday(beat.at, timeZone)}
        </li>
      ))}
      <li className="due">next</li>
    </ol>
  );
}
