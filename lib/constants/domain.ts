import { every, num } from "@/lib/format/number";

/** 51 §2, verbatim. Key order is render order wherever a picker iterates one of these maps. */

export const REGIONS = { sgp: "Singapore", fra: "Frankfurt", iad: "Virginia" } as const;
export type RegionId = keyof typeof REGIONS;

/** `TYPES[t][0]` = long human label, `TYPES[t][1]` = short badge label. */
export const TYPES = {
  http: ["Website or API", "HTTP"],
  keyword: ["Text on a page", "Keyword"],
  tcp: ["TCP port", "TCP"],
  icmp: ["Ping", "Ping"],
  ssl: ["TLS certificate", "SSL"],
  dns: ["DNS record", "DNS"],
  domain: ["Domain expiry", "Domain"],
  cron: ["Cron job heartbeat", "Heartbeat"],
  perf: ["Page speed", "Performance"],
} as const satisfies Record<string, readonly [string, string]>;
export type MonitorType = keyof typeof TYPES;

/** The types the demo is allowed to "break". */
export const LIGHT: readonly MonitorType[] = ["http", "keyword", "tcp", "icmp", "ssl", "dns"];
/** The types that have an HTTP status code. */
export const WEB: readonly MonitorType[] = ["http", "keyword"];

export const CAUSE = {
  timeout: "did not answer in time",
  dns: "its name did not resolve",
  nxdomain: "its name does not exist",
  connect: "the connection was refused",
  tls: "the TLS handshake failed",
  tls_chain: "its certificate is not trusted",
  tls_hostname: "its certificate is for another name",
  cert_expiring: "its certificate expires soon",
  domain_expiring: "its domain expires soon",
  keyword_missing: "the expected text is missing",
  keyword_present: "text that must not appear is there",
  assert_failed: "a check on the response failed",
  no_reply: "it does not answer ping",
  dns_mismatch: "its DNS record changed",
  no_checkin: "it did not check in",
  job_failed: "the job reported a failure",
  slow: "it is slow",
  degrading: "it is slower than usual",
  perf_budget: "it is over its performance budget",
} as const;
export type CauseCode = keyof typeof CAUSE;

export const REASON = {
  404: "Not Found",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
  504: "Gateway Timeout",
} as const;
export type ReasonStatus = keyof typeof REASON;

export type PlanId = "free" | "pro" | "business";

export interface Plan {
  readonly name: string;
  readonly monitors: number;
  /** Fastest allowed check interval, in seconds. */
  readonly min: number;
  /** Paid-channel messages a month. `0` on Free. */
  readonly paid: number;
  readonly evidence: number;
  readonly audit: number;
  readonly domain: boolean;
  readonly sso: boolean;
}

export const PLANS: Readonly<Record<PlanId, Plan>> = {
  free: {
    name: "Free",
    monitors: 10,
    min: 180,
    paid: 0,
    evidence: 30,
    audit: 30,
    domain: false,
    sso: false,
  },
  pro: {
    name: "Pro",
    monitors: 100,
    min: 30,
    paid: 300,
    evidence: 30,
    audit: 90,
    domain: true,
    sso: false,
  },
  business: {
    name: "Business",
    monitors: 1000,
    min: 30,
    paid: 3000,
    evidence: 90,
    audit: 730,
    domain: true,
    sso: true,
  },
};

export type PlanRow = readonly [label: string, value: (p: Plan) => string];

/** Row order is the Plans table row order. */
export const PLAN_ROWS: readonly PlanRow[] = [
  ["Monitors", (p) => num(p.monitors)],
  ["Fastest check", (p) => "Every " + every(p.min)],
  ["Channels", (p) => (p.paid ? "All nine" : "Six, no SMS, WhatsApp or calls")],
  ["SMS, WhatsApp and calls a month", (p) => num(p.paid)],
  ["Evidence kept", (p) => p.evidence + " days"],
  ["Status page on your own domain", (p) => (p.domain ? "Yes" : "No")],
  ["Single sign-on (OIDC)", (p) => (p.sso ? "Yes" : "No")],
  ["Audit log search", (p) => (p.audit > 365 ? "2 years" : p.audit + " days")],
];

/** Interval picker options: `[seconds, label]`. Options below `plan().min` are gated. */
export const IVS: readonly (readonly [seconds: number, label: string])[] = [
  [30, "30 seconds"],
  [60, "1 minute"],
  [180, "3 minutes"],
  [300, "5 minutes"],
  [600, "10 minutes"],
];
