import type { ReactElement } from "react";
import type { RegionId } from "@/lib/api/contracts/scalars";
import { REGIONS } from "@/lib/constants/domain";

export interface ShotProps {
  /** The HTTP status, or `0` when the connection never completed. */
  readonly code: number;
  /** The reason phrase that goes beside the status, e.g. `"Service Unavailable"`. */
  readonly why: string;
  readonly region: RegionId;
}

/**
 * 53 §8.7 — a drawing of the broken page, not a screenshot. `.sh-*` are hard-coded light-mode
 * hexes in `styles/app/02-shell.css`: it is a picture of a white page and must not follow
 * `html[data-theme="dark"]`.
 */
export function Shot({ code, why, region }: ShotProps): ReactElement {
  return (
    <figure className="shot">
      <h3>Screenshot</h3>
      <svg
        viewBox="0 0 320 200"
        role="img"
        aria-label="Screenshot of the page when the incident opened"
      >
        <rect width="320" height="200" rx="6" className="sh-bg" />
        <rect width="320" height="22" className="sh-bar" />
        <circle className="sh-c" cx="12" cy="11" r="3" />
        <circle className="sh-c" cx="23" cy="11" r="3" />
        <circle className="sh-c" cx="34" cy="11" r="3" />
        <rect x="50" y="5" width="220" height="12" rx="6" className="sh-bg" />
        <text x="160" y="106" textAnchor="middle" className="sh-h">
          {code ? `${code} ${why}` : "This site can’t be reached"}
        </text>
        <text x="160" y="126" textAnchor="middle" className="sh-s">
          {code ? "nginx" : "ERR_CONNECTION_TIMED_OUT"}
        </text>
      </svg>
      <figcaption className="lab">
        {`Taken once, when the incident opened, from ${REGIONS[region]}. 1280 × 800.`}
      </figcaption>
    </figure>
  );
}
