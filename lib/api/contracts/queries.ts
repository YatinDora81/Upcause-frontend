/** §5.4 — frozen now so the shapes survive the backend. */

import type {
  AuditVia,
  IncidentState,
  Ms,
  MonitorStatus,
  MonitorType,
  RangeKey,
  RegionId,
} from "./scalars";

export interface MonitorQuery {
  q?: string;
  status?: "all" | MonitorStatus;
  type?: "all" | MonitorType;
  group?: "all" | string;
  cursor?: string;
  limit?: number;
}

export interface IncidentQuery {
  q?: string;
  state?: "all" | IncidentState;
  cursor?: string;
  limit?: number;
}

export interface CheckQuery {
  monitor: string;
  count: number;
  region?: "all" | RegionId;
}

export interface ChartQuery {
  monitor: string;
  range: RangeKey;
  region: "all" | RegionId;
}

export interface UptimeQuery {
  monitor: string;
  days: number;
}

export interface AuditQuery {
  via?: "all" | AuditVia;
  cursor?: string;
  limit?: number;
}

export interface InsightsQuery {
  from: Ms;
  to: Ms;
}
