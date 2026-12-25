import type { ReactElement } from "react";
import { UBARS, UPTIME_DAYS } from "./coverage.data";

export interface UptimeBarsProps {
  /** The bars are a picture, so the row needs its own name: "Website uptime, last 90 days". */
  readonly label: string;
  /** 0-based day indices that were only partly up; they get `.part`. */
  readonly part?: readonly number[];
}

/**
 * 30 §4.3 — ninety daily uptime bars.
 *
 * A **server** component, and the whole point of it: the source generated these ninety `<i>`s
 * with `innerHTML` on load, which is the one piece of the page's script that buys nothing. Here
 * they are markup, so the strip is painted on first paint and costs zero JavaScript.
 *
 * The source's comma-separated `data-part` string becomes a `number[]`, and the attribute is
 * gone — nothing reads it once the children are server-rendered.
 */
export function UptimeBars({ label, part }: UptimeBarsProps): ReactElement {
  return (
    <div className={UBARS} role="img" aria-label={label}>
      {Array.from({ length: UPTIME_DAYS }, (_, day) => (
        <i key={day} className={part?.includes(day) === true ? "part" : undefined} />
      ))}
    </div>
  );
}
