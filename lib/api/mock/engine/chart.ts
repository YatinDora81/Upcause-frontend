/**
 * 51 §7.13 — the response-time series.
 *
 * Returns **data**: 60 buckets, the outage bands already clamped to the range, and the y-axis
 * ceiling. The `W=800 H=180` geometry, `toFixed(1)`, the minimum band width of 3, the gridlines
 * and the svg's `aria-label` all live in `features/console/kit/Plot.tsx` (§5.8).
 */

import type { Ms } from "@/lib/clock";
import type { RegionId } from "@/lib/constants/domain";
import { DAY, HOUR } from "@/lib/format/time";
import type { ChartBand, ChartPoint, ChartSeries } from "../../contracts/check";
import type { Monitor } from "../../contracts/monitor";
import type { RangeKey } from "../../contracts/scalars";
import { hash, noise } from "./rng";

export const RANGES: Readonly<Record<RangeKey, number>> = {
  "6h": 6 * HOUR,
  "24h": DAY,
  "7d": 7 * DAY,
  "30d": 30 * DAY,
};

/** Exactly 60 buckets, oldest → newest. */
export const CHART_BUCKETS = 60;

export function chart(m: Monitor, range: RangeKey, creg: "all" | RegionId, now: Ms): ChartSeries {
  const span = RANGES[range];
  const end = now;
  const n = CHART_BUCKETS;
  const step = span / n;
  // An absent or invalid region silently falls back to "all".
  const region: "all" | RegionId = creg !== "all" && m.regions.includes(creg) ? creg : "all";
  const rs: readonly RegionId[] = region === "all" ? m.regions : [region];

  const points: ChartPoint[] = Array.from({ length: n }, (_, i) => {
    const a = end - span + i * step;
    const b = a + step;
    const o = m.outages.find((x) => x.from < b && x.to > a);
    // `Math.max()` of an empty list is -Infinity, which no wire format survives; a region-less
    // monitor reports 0 instead and `max: null` already tells the view to render the empty state.
    const v = rs.length
      ? Math.max(
          ...rs.map(
            (r) =>
              (m.base[r] || 180) *
              (0.95 +
                0.16 * noise(hash(m.id + r) + Math.floor(a / step)) +
                0.05 * Math.sin((a / DAY) * 6.283)),
          ),
        )
      : 0;
    return {
      v: Math.round(o && o.cause === "slow" ? v * 11 : v),
      gap:
        b < m.created ||
        (!!o && o.sev !== "warning" && Math.min(o.to, b) - Math.max(o.from, a) >= step / 2),
    };
  });

  const okp = points.filter((p) => !p.gap);
  const max = !okp.length || !rs.length ? null : Math.max(...okp.map((p) => p.v)) * 1.2;

  const bands: ChartBand[] = m.outages
    .filter((o) => o.sev !== "warning" && o.to > end - span && o.from < end)
    .map((o) => ({ from: Math.max(end - span, o.from), to: Math.min(end, o.to) }));

  return { points, bands, from: end - span, to: end, region, max };
}
