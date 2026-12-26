/** 51 §4.2–4.3 — the monitor, its spec, its outage history, and the group it belongs to. */

import type { Check } from "./check";
import type {
  CauseCode,
  ManagedBy,
  MonitorStatus,
  MonitorType,
  Ms,
  RegionId,
  Severity,
} from "./scalars";

export interface Outage {
  from: Ms;
  /** Infinity while the outage is still open. */
  to: Ms | typeof Infinity;
  cause: CauseCode;
  sev: Severity;
  /** true only for outages created live by the demo engine. */
  live?: boolean;
}

export interface Assertion {
  source: "json";
  path: string;
  op: "eq" | "gt";
  /** Always a string, even for numeric comparisons: `"0"`, not `0`. */
  value: string;
}

export interface PerfBudget {
  lcp_ms: number;
  cls_x1000: number;
  tbt_ms: number;
}

export interface PerfSample extends PerfBudget {
  weight_kb: number;
}

/** The six verbs the monitor form offers (53 §5.1 field 10). The seed only uses GET and POST. */
export type HttpMethod = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface MonitorSpec {
  // http / keyword
  method?: HttpMethod;
  /** A string, not a number: `"200"`. */
  expect_status?: string;
  asserts?: Assertion[];
  /** Header NAMES only — values are sealed server-side and never echoed back. */
  headers?: string[];
  has_body?: boolean;
  slow_ms?: number;
  /** Consecutive slow checks before a warning opens. */
  slow_for?: number;
  early_warning?: boolean;
  // keyword
  keyword?: string;
  keyword_mode?: "present" | "absent";
  // ssl / domain
  ssl_warn_days?: number;
  expiry_days?: number;
  // dns
  record?: string;
  expect?: string[];
  // cron
  grace_s?: number;
  checkin_rev?: number;
  // perf
  budget?: PerfBudget;
  perf?: PerfSample;
}

export interface Monitor {
  id: string;
  name: string;
  type: MonitorType;
  /** URL, `host:port`, bare hostname, IP, or "" for cron heartbeats. */
  target: string;
  /** Check interval in SECONDS. */
  interval: number;

  /** Seconds; `checkAt` multiplies by 1000. */
  timeout: number;
  regions: RegionId[];
  /** Regions that must agree before an incident opens. */
  quorum: number;
  confirm: number;
  spec: MonitorSpec;
  tags: string[];
  /** `Group["id"]` or "". */
  group: string;
  /** `Policy["id"]` or "" — "" falls back to the default policy. */
  policy: string;
  status: MonitorStatus;
  /** When the current status began. */
  since: Ms;
  paused: boolean;
  managed: ManagedBy;
  /** Heartbeat slug, e.g. `"nightly-backup"`. */
  key: string;
  /** Baseline response time per region, in ms. */
  base: Partial<Record<RegionId, number>>;
  outages: Outage[];
  created: Ms;
  version: number;

  /** Paused by a downgrade. Settings and history are kept; a bigger plan starts it again. */
  byplan?: boolean;
  /** Failed before it ever passed: said once, pages nobody (§09). */
  never?: boolean;
  /** Waiting for the first check or check-in. */
  fresh?: boolean;
  /** Cause of the first failed check, when `never` is true. */
  fail?: CauseCode | "";
  /** True when Save followed a completed Test of the same check. */
  tested?: boolean;

  /** The pinned first check `addMonitor()` writes; `checksOf` appends it. */
  first?: Check | null;
  /**
   * Set on the stand-in record an incident gets when its monitor was deleted (`imon()`).
   * The stand-in is complete rather than partial, so no view has to guard a missing field.
   */
  gone?: true;
}

export interface Group {
  id: string;
  name: string;
  /** URL/slug key: lowercased name with every run of non-word characters replaced by `-`. */
  key: string;
}

export interface GroupInput {
  name: string;
}

/** What `readMonitor()` produces — the same fields the API validates (53 §5.2). */
export interface MonitorInput {
  name: string;
  type: MonitorType;
  target: string;
  interval: number;
  regions: RegionId[];
  quorum: number;
  confirm: number;
  spec: MonitorSpec;
  tags: string[];
  group: string;
  policy: string;
}

/** `target` is absent on purpose: PATCH force-restores the stored value (53 §5.6). */
export type MonitorPatch = Partial<Omit<MonitorInput, "target">> & {
  /** `If-Match` / `?if_match=` optimistic-concurrency token. */
  version?: number;
  paused?: boolean;
};
