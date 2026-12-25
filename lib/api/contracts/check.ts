/**
 * 51 §4.5, §4.13, §7.12–7.13 — what a probe saw, and the three derived series the views draw.
 *
 * `chart()` and `dayBars()` return **data**, never HTML. The class names, the 99.95 / 99
 * thresholds and the `W=800 H=180 n=60 max*1.2` geometry live in
 * `features/console/kit/Plot.tsx` and `DayBars.tsx` (§5.8).
 */

import type { CauseCode, CheckKind, Ms, RegionId } from "./scalars";

export interface Check {
  /** The slot timestamp. */
  at: Ms;
  region: RegionId;
  /** A *slow* check is still a successful check — `ok` stays true (51 §7.10). */
  ok: boolean;
  /** "" when ok; otherwise the outage cause code. */
  error: "" | CauseCode;
  /** 200 for web types when ok, the parsed `http_NNN` status when failing, else 0. */
  code: number;
  total: number;
  dns: number;
  tcp: number;
  /** 0 for plain-`http:` targets and for the types that do not negotiate TLS. */
  tls: number;
  ttfb: number;
  kind: CheckKind;
}

/** A cron monitor's check-in. */
export interface Beat {
  at: Ms;
  /** true when the beat predates the monitor's creation — render as an empty slot. */
  none: boolean;
  ok: boolean;
}

/** One day of the 90-day strip. `uptime` is null when there is no data: render `"—"`. */
export interface DayBar {
  from: Ms;
  uptime: number | null;
}

export interface ChartPoint {
  /** Response time in ms for this bucket. */
  v: number;
  /** The bucket predates the monitor, or an outage covers at least half of it. */
  gap: boolean;
}

export interface ChartBand {
  from: Ms;
  to: Ms;
}

export interface ChartSeries {
  /** Exactly 60 buckets, oldest → newest. */
  points: ChartPoint[];
  /** Non-warning outages overlapping the range, already clamped to it. */
  bands: ChartBand[];
  from: Ms;
  to: Ms;
  /** `"all"` or the one region the series was computed for. */
  region: "all" | RegionId;
  /** Y-axis ceiling (peak × 1.2). null when every point is a gap, or there are no regions. */
  max: number | null;
}

/** The synthetic first check a new monitor is probed with (53 §5.3). */
export interface ProbeOutcome {
  ok: boolean;
  /** The region the probe ran from — `m.regions[0]`, or "" for cron. */
  region: RegionId | "";
  /** "" when the probe passed. */
  cause: "" | CauseCode;
  /** The record pinned onto the monitor as `first` when the probe passed. */
  check: Check | null;
}
