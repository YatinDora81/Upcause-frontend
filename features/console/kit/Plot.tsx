import type { ReactElement } from "react";
import type { ChartSeries, RangeKey } from "@/lib/api/contracts";
import { REGIONS } from "@/lib/constants/domain";
import { num } from "@/lib/format/number";
import { EmptyState } from "./EmptyState";

export interface PlotProps {
  /** Already bucketed by `api.checks.chart()`: 60 points, clamped bands, the y ceiling. */
  readonly series: ChartSeries;
  /** Only used for the left axis label, verbatim `"{range} ago"`. */
  readonly rangeKey: RangeKey;
}

/** 51 §7.13 — the viewBox is 800×180 user units, stretched by `width:100%;height:100%`. */
const W = 800;
const H = 180;
/** The smallest an outage band may be drawn, so a 20-second outage is still visible. */
const MIN_BAND = 3;

/**
 * 51 §7.13 — `chart(m)`, as elements. Geometry only: the bucket values, the gap flags and the
 * band windows all arrive computed. `preserveAspectRatio="none"` plus
 * `vector-effect:non-scaling-stroke` on `.gl`/`.ln` is what keeps the strokes 1px/1.5px under
 * the non-uniform stretch.
 */
export function Plot({ series, rangeKey }: PlotProps): ReactElement {
  const { points, bands, from, to, region, max } = series;

  if (max == null || points.length === 0) {
    return <EmptyState text="No data in this range yet." />;
  }

  const n = points.length;
  const span = Math.max(1, to - from);
  const x = (i: number): string => (((i + 0.5) / n) * W).toFixed(1);
  const y = (v: number): string => (H - (v / max) * H).toFixed(1);

  // Gaps split the series into runs; a run of one point draws nothing, as in the source.
  let line = "";
  let area = "";
  let run: number[] = [];
  const flush = (): void => {
    if (run.length > 1) {
      const first = run[0] ?? 0;
      const last = run[run.length - 1] ?? 0;
      const d = run.map((i, k) => `${k ? "L" : "M"}${x(i)} ${y(points[i]?.v ?? 0)}`).join("");
      line += d;
      area += `${d}L${x(last)} ${H}L${x(first)} ${H}Z`;
    }
    run = [];
  };
  points.forEach((p, i) => (p.gap ? flush() : run.push(i)));
  flush();

  const middle = `95th percentile, ${region === "all" ? "slowest region" : REGIONS[region]}. Red is down.`;

  return (
    <>
      <div className="plot">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Response time over the chosen range. Red bands are outages."
        >
          <path className="gl" d={`M0 ${H / 4}H${W}M0 ${H / 2}H${W}M0 ${(H * 3) / 4}H${W}`} />
          {bands.map((band) => {
            const a = Math.max(0, ((band.from - from) / span) * W);
            const b = Math.min(W, ((band.to - from) / span) * W);
            return (
              <rect
                key={`${band.from}-${band.to}`}
                className="band"
                x={a.toFixed(1)}
                y="0"
                width={Math.max(MIN_BAND, b - a).toFixed(1)}
                height={H}
              />
            );
          })}
          <path className="ar" d={area} />
          <path className="ln" d={line} />
        </svg>
        <span className="ymax">{`${num(Math.round(max))} ms`}</span>
      </div>
      <div className="axis-row">
        <span>{`${rangeKey} ago`}</span>
        <span>{middle}</span>
        <span>now</span>
      </div>
    </>
  );
}
