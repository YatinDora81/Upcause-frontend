import { Fragment, type ReactElement } from "react";
import type { RegionId } from "@/lib/api/contracts/scalars";
import { cx } from "@/lib/cx";
import { REGIONS } from "@/lib/constants/domain";
import { LAND } from "@/lib/constants/world-map";
import type { Tone } from "@/lib/constants/tone";

export interface MapMarker {
  readonly region: RegionId;
  /** `""` healthy, `warn` 90–99.5 % passing, `bad` below 90 % (55 §A.4.2). */
  readonly tone: Tone;
}

export interface MapLabel {
  readonly region: RegionId;
  /** `"184 ms"`, or the literal `"idle"` when no monitor probes from there. */
  readonly value: string;
}

export interface WorldMapProps {
  readonly markers: readonly MapMarker[];
  readonly labels: readonly MapLabel[];
  readonly className?: string;
}

/** 55 §A.4.1 — `[cx, cy, left%, top%, leftFlipped]`, lifted from temp/index-3.html line 1216. */
const POS: Readonly<Record<RegionId, readonly [number, number, number, number, 0 | 1]>> = {
  sgp: [568, 189, 78.9, 57.3, 1],
  fra: [377, 72, 52.4, 21.8, 0],
  iad: [205, 98, 28.5, 29.7, 1],
};

const VIEW_BOX = "0 0 720 330";

/**
 * 55 §A.4.3 — the probe-region map. `LAND` is the byte-exact dash geometry; `.land`'s
 * `stroke-dasharray:0 10` + round caps is what turns it into a dot matrix.
 *
 * The labels are HTML siblings of the `<svg>`, positioned in per-cent against `.map`, and come
 * after **all** the circles — a halo drawn later would sit on top of a neighbouring label.
 */
export function WorldMap({ markers, labels, className }: WorldMapProps): ReactElement {
  return (
    <div className={cx("map", className)}>
      <svg viewBox={VIEW_BOX} role="img" aria-label="The three probe regions on a world map">
        <path className="land" d={LAND} />
        {markers.map(({ region, tone }) => {
          const [cxPos, cyPos] = POS[region];
          return (
            // A keyed Fragment, not a <g>: the two circles stay direct children of the <svg>.
            <Fragment key={region}>
              <circle className={cx("mk-h", tone)} cx={cxPos} cy={cyPos} r="11" />
              <circle className={cx("mk-d", tone)} cx={cxPos} cy={cyPos} r="4.5" />
            </Fragment>
          );
        })}
      </svg>
      {labels.map(({ region, value }) => {
        const [, , left, top, flipped] = POS[region];
        return (
          <span
            key={region}
            className={cx("mk-l", flipped === 1 && "lf")}
            style={{ left: `${left}%`, top: `${top}%` }}
          >
            {REGIONS[region]}
            <b>{value}</b>
          </span>
        );
      })}
    </div>
  );
}
