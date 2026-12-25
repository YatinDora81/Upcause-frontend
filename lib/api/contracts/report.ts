/**
 * 51 §4.12, 55 §A — the scheduled email summary and its preview, plus the three Insights
 * aggregates it is the mailed form of. §2's file list has no `insights.ts`; the aggregates live
 * with the report because the report *is* the insights overview, posted.
 */

import type { Ms, RegionId, ReportCadence } from "./scalars";

export interface Report {
  id: string;
  cadence: ReportCadence;
  tz: string;
  /** Minutes from local midnight. 540 = 09:00. */
  send_at: number;
  recipients: string[];
  /** Last send time; 0 means "Not yet". */
  last: Ms;
}

export interface ReportInput {
  cadence: ReportCadence;
  tz: string;
  send_at: number;
  recipients: string[];
}

export interface ReportIncidentRow {
  id: string;
  name: string;
  started: Ms;
  /** null while the incident is still open — the cell reads "open". */
  lasted: number | null;
}

/**
 * The mail the recipients get. Its incident filter deliberately differs from Insights: strict
 * `started > t - days*DAY`, no upper bound, and `quiet` incidents are **not** excluded (55 §A.5.7).
 */
export interface ReportPreview {
  cadence: ReportCadence;
  days: number;
  /** null when the span is zero — render `"—"`. */
  uptime: number | null;
  downtime: number;
  incidents: ReportIncidentRow[];
}

/* ── Insights (55 §A.2–A.4) ─────────────────────────────────────────────────── */

/** One window of the Overview tab. Incidents are critical, not quiet, `started` in `[from, to)`. */
export interface WindowStats {
  /** null when nothing was measurable — render `"—"`. */
  uptime: number | null;
  incidents: number;
  /** A still-open incident counts up to `to`. */
  downtime: number;
  /** Synthetic: per monitor, `floor((to - max(from, created)) / interval)`, clamped at 0. */
  checks: number;
}

export interface GroupHealth {
  name: string;
  monitors: number;
  uptime: number | null;
  incidents: number;
  /** `suspect` collapses into `degraded`; there is no third tag. */
  now: "up" | "degraded" | "down";
}

export interface InsightsOverview {
  current: WindowStats;
  /** The window immediately before `current`, of the same length. */
  previous: WindowStats;
  /** Always ends with the synthetic "No group" bucket; empty buckets are dropped. */
  groups: GroupHealth[];
  /** How many monitors the numbers cover. */
  monitors: number;
}

/** One of twelve weeks, oldest first. Each median is an UPPER median, never an average. */
export interface WeekStat {
  from: Ms;
  incidents: number;
  /** detected − started. */
  detect: number | null;
  /** acked − **detected**. */
  acknowledge: number | null;
  /** resolved − **started**. */
  recover: number | null;
}

/** One probe region, in `REGIONS` key order. */
export interface RegionStat {
  region: RegionId;
  /** Eligible monitors: not paused, not pending, light type, probing from this region. */
  monitors: number;
  /** null when no monitor probes from here. */
  passing: number | null;
  /** Derived, not measured: mean baseline × 1.12, rounded. 0 when there are no monitors. */
  p95: number;
}
