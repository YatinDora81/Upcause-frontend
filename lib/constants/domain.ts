import { every, num } from "@/lib/format/number";

/** Design v4 §2, verbatim. Key order is render order wherever a picker iterates one of these maps. */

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

/** Types the New monitor form offers. SSL and domain expiry are watched once per site. */
export const FORM_TYPES: readonly MonitorType[] = [
  "http",
  "keyword",
  "tcp",
  "icmp",
  "dns",
  "cron",
  "perf",
];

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
  above_baseline: "it is slower than usual",
  perf_budget: "it is over its performance budget",
  blocked: "its address is not on the public internet",
} as const;
export type CauseCode = keyof typeof CAUSE;

export const REASON = {
  403: "Forbidden",
  404: "Not Found",
  429: "Too Many Requests",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
  504: "Gateway Timeout",
} as const;
export type ReasonStatus = keyof typeof REASON;

export type PlanId = "free" | "starter" | "pro" | "business";

export interface Plan {
  readonly name: string;
  readonly rank: number;
  readonly monitors: number;
  /** Fastest allowed check interval, in seconds. */
  readonly min: number;
  /** Paid-channel messages a month. `0` on Free. */
  readonly paid: number;
  readonly evidence: number;
  readonly audit: number;
  readonly domain: boolean;
  readonly sso: boolean;
  readonly tokens: number;
  readonly pitch: string;
}

export const PLANS: Readonly<Record<PlanId, Plan>> = {
  free: {
    name: "Free",
    rank: 0,
    monitors: 10,
    min: 300,
    paid: 0,
    evidence: 30,
    audit: 30,
    domain: false,
    sso: false,
    tokens: 50_000,
    pitch: "For a side project you still care about.",
  },
  starter: {
    name: "Starter",
    rank: 1,
    monitors: 50,
    min: 60,
    paid: 100,
    evidence: 30,
    audit: 90,
    domain: true,
    sso: false,
    tokens: 200_000,
    pitch: "For a small team with customers.",
  },
  pro: {
    name: "Pro",
    rank: 2,
    monitors: 200,
    min: 30,
    paid: 300,
    evidence: 90,
    audit: 365,
    domain: true,
    sso: false,
    tokens: 1_000_000,
    pitch: "For a product people pay for.",
  },
  business: {
    name: "Business",
    rank: 3,
    monitors: 1000,
    min: 10,
    paid: 3000,
    evidence: 90,
    audit: 730,
    domain: true,
    sso: true,
    tokens: 5_000_000,
    pitch: "For when minutes are money.",
  },
};

export type PlanRow = readonly [label: string, value: (p: Plan) => string];

const keep = (d: number): string => (d >= 730 ? "2 years" : d >= 365 ? "1 year" : d + " days");

/** Row order is the Plans table row order. */
export const PLAN_ROWS: readonly PlanRow[] = [
  ["Monitors", (p) => num(p.monitors)],
  ["Fastest check", (p) => "Every " + every(p.min)],
  ["Texts and calls a month", (p) => (p.paid ? num(p.paid) : "None")],
  ["Evidence kept", (p) => p.evidence + " days"],
  ["Audit log kept", (p) => keep(p.audit)],
  ["Own status domain", (p) => (p.domain ? "Yes" : "No")],
  ["Single sign-on", (p) => (p.sso ? "Yes" : "No")],
  ["Assistant tokens", (p) => num(p.tokens)],
];

/** Interval picker options: `[seconds, label]`. The plan may run a monitor slower; the choice is kept. */
export const IVS: readonly (readonly [seconds: number, label: string])[] = [
  [10, "10 seconds"],
  [30, "30 seconds"],
  [60, "1 minute"],
  [180, "3 minutes"],
  [300, "5 minutes"],
  [600, "10 minutes"],
];

export const CRON_IVS: readonly (readonly [seconds: number, label: string])[] = [
  [300, "5 minutes"],
  [900, "15 minutes"],
  [3600, "1 hour"],
  [21600, "6 hours"],
  [86400, "1 day"],
  [604800, "1 week"],
];

export const PERF_IVS: readonly (readonly [seconds: number, label: string])[] = [
  [300, "5 minutes"],
  [600, "10 minutes"],
  [1800, "30 minutes"],
  [3600, "1 hour"],
];

export const GRACE: readonly (readonly [seconds: number, label: string])[] = [
  [60, "1 minute"],
  [300, "5 minutes"],
  [1800, "30 minutes"],
  [3600, "1 hour"],
];

export const PLAN_IDS = Object.keys(PLANS) as readonly PlanId[];

/** Days before a certificate or a domain runs out on which the team is told. */
export const EXPIRY_WARN = [30, 14, 7, 1] as const;

/** Days after a failed payment on which it is tried again. */
export const RETRY_DAYS = [1, 3, 7] as const;

export const SALES_MAIL = "sales@example.com";
export const STATUS_HOST = "pages.example.net";
export const PING_URL = "https://ping.example.com/";
