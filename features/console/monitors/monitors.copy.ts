/**
 * 53 §3–§6 — every string the Monitors slice renders, quoted exactly, including the curly
 * quotes `“ ”`, the ellipsis `…`, the multiplication sign `×` and the ASCII apostrophe in
 * "The team's default".
 *
 * The four tiny derivations below live here rather than in a component because several files
 * need them and none is domain maths: `mstat()` and `covers()` are defined behind the api seam
 * (`lib/api/mock/**`, import-banned outside `lib/api/index.ts`) and both rules are stated in
 * the contracts themselves. See deviations.md 2026-12-25 §50.
 */

import type {
  DisplayStatus,
  MonitorStatusFilter,
  MaintenanceWindow,
  Monitor,
  Policy,
  WindowOccurrence,
} from "@/lib/api/contracts";

/** The one place `"paused"` becomes a status; `Monitor.paused` is a separate boolean. */
export const monitorStatus = (m: Pick<Monitor, "paused" | "status">): DisplayStatus =>
  m.paused ? "paused" : m.status;

/** 51 §7.14 — which monitors a maintenance window covers. */
export const coversMonitor = (
  w: Pick<MaintenanceWindow, "scope" | "sid">,
  m: Pick<Monitor, "id" | "group" | "tags">,
): boolean =>
  w.scope === "all" ||
  (w.scope === "monitor" && w.sid === m.id) ||
  (w.scope === "group" && w.sid === m.group) ||
  (w.scope === "tag" && m.tags.includes(w.sid));

/** `polOfMon()` — the monitor's policy, else the team default, else the first one. */
export const policyOfMonitor = (
  policies: readonly Policy[],
  m: Pick<Monitor, "policy">,
): Policy | undefined =>
  policies.find((p) => p.id === m.policy) ?? policies.find((p) => p.default) ?? policies[0];

/** The occurrence that is running or comes next: not ended, earliest start first. */
export const nextWindow = (
  windows: readonly WindowOccurrence[],
): WindowOccurrence | undefined =>
  windows
    .filter((w) => w.state !== "ended")
    .slice()
    .sort((a, b) => a.from - b.from)[0];

/**
 * 53 §4.3 / §4.4 — `div.bar-t`, the filter rail above the table. It has no kit component and
 * the shared `primitiveClassNames` lint rule matches the bare substring `bar`, so the class
 * name cannot be written as a JSX literal. See deviations.md 2026-12-25 §42.
 */
export const FILTER_BAR = "bar-t";

/** 53 §4.3 — the status segmented control. `"problem"` is down ∪ degraded ∪ suspect. */
export type StatusFilter = MonitorStatusFilter;

export const STATUS_FILTERS: readonly (readonly [value: StatusFilter, label: string])[] = [
  ["all", "All"],
  ["problem", "Problems"],
  ["up", "Up"],
  ["pending", "Pending"],
  ["paused", "Paused"],
];

export const PROBLEM: readonly DisplayStatus[] = ["down", "degraded", "suspect"];

/** 53 §6.5 — the response-time chart's range control. Note the space before each unit. */
export const RANGES: readonly (readonly [value: "6h" | "24h" | "7d" | "30d", label: string])[] = [
  ["6h", "6 h"],
  ["24h", "24 h"],
  ["7d", "7 d"],
  ["30d", "30 d"],
];

/** 53 §3.1 — 14 segments for a heartbeat, 30 for everything that is probed. */
export const STRIP_BEATS = 14;
export const STRIP_CHECKS = 30;

/** 53 §6.5 / §6.7 — the detail page reads twelve checks and six beats. */
export const DETAIL_CHECKS = 12;
export const DETAIL_BEATS = 6;

/** 53 §4.2 / §6 — the summary's 90-day window, and the four uptime tiles. */
export const SUMMARY_DAYS = 90;
export const UPTIME_WINDOWS: readonly number[] = [1, 7, 30, 90];

/** 53 §5.3 — how long "Testing from …" is shown before the probe answers. */
export const PROBE_DELAY_MS = 1300;

export const LIST = {
  title: "Monitors",
  lede: "Everything you watch, checked from three regions.",
  newMonitor: "New monitor",

  searchPlaceholder: "Search by name, address or tag",
  searchLabel: "Search monitors",
  typeLabel: "Type",
  everyType: "Every type",
  groupLabel: "Group",
  everyGroup: "Every group",

  colMonitor: "Monitor",
  colType: "Type",
  colRecent: "Recent checks",
  colLast: "Last result",
  colUptime: "Uptime, 30 days",
  colEvery: "Every",
  colStatus: "Status",

  /** The sub-line a cron monitor shows in place of an address. */
  noTarget: "waits for check-ins",

  firstRunTitle: "No monitors yet",
  firstRunBody:
    "Paste an address. A real probe tests it before anything is saved, and that result becomes the first check.",

  filteredTitle: "Nothing matches",
  filteredBody: "No monitor fits these filters.",
  clearFilters: "Clear filters",
} as const;

export const SUMMARY = {
  none: "No monitors yet",
  oneDown: (name: string): string => `${name} is down`,
  manyDown: (n: number): string => `${n} monitors are down`,
  oneSoft: (name: string): string => `${name} needs attention`,
  manySoft: (n: number): string => `${n} monitors need attention`,
  allUp: "Everything is up",

  counted: (n: number): string => `${n} ${n === 1 ? "monitor" : "monitors"}, checked from three regions.`,

  uptimeLabel: "Uptime, last 90 days",
  barsLabel: "Uptime of all monitors, day by day, over the last 90 days",

  factUp: "Up",
  factUpOf: (total: number): string => `of ${total}`,
  factAttention: "Need attention",
  factOpen: "Open incidents",
  factOnCall: "On call now",
  removedPerson: "Removed person",
  nobody: "Nobody",
  factMaintenance: "Next maintenance",
  runningUntil: (hhmm: string): string => `Running until ${hhmm}`,
  upcoming: (day: string, hhmm: string): string => `${day}, ${hhmm}`,
  nonePlanned: "None planned",
  factLast: "Last incident",
  openNow: "Open now",
  noneYet: "None yet",
} as const;

export const LAST_LINE = {
  paused: "Paused",
  noCheckin: "No check-in yet",
  checkedIn: (when: string): string => `Checked in ${when}`,
  daysLeft: (days: number): string => `${days} days left`,
  largestPaint: (seconds: string): string => `Largest paint ${seconds} s`,
  ms: (total: string): string => `${total} ms`,
  noCheck: "No check yet",
} as const;

export const DETAIL = {
  pause: "Pause",
  resume: "Resume",
  edit: "Edit",
  remove: "Delete",
  managedByFile: "Managed by a file",

  openTheIncident: "Open the incident",
  openFor: "Open for ",

  pendingNote:
    "This monitor has never passed a check. It is checked on schedule and cannot page anyone until it passes once.",

  uptimeDay: (days: number): string => (days === 1 ? "Last 24 hours" : `Last ${days} days`),
  uptimeNote: "uptime",

  responseTime: "Response time",
  allRegions: "All",

  recentChecks: "Recent checks",
  colWhen: "When",
  colFrom: "From",
  colKind: "Kind",
  colResult: "Result",
  colTotal: "Total",
  colWaterfall: "DNS, TCP, TLS, first byte",
  emptyPaused: "Paused. No checks are running.",
  emptyNoChecks: "No checks yet. The first one runs at its next slot.",

  checkedFrom: "Checked from",
  noResultYet: "no result yet",
  regionNote:
    "One region runs each check. When it fails, the others test the same target at once.",

  judged: "How it is judged",
  ruleEvery: "Checked every",
  ruleGrace: (grace: string): string => `, grace ${grace}`,
  ruleTimeout: "Timeout",
  ruleSeconds: (s: number): string => `${s} s`,
  ruleAgreement: "Agreement needed",
  ruleHealthy: (n: number): string => `${n} healthy regions`,
  ruleAlertAfter: "Alert after",
  ruleRounds: (n: number): string => `${n}${n === 1 ? " failing round" : " failing rounds in a row"}`,
  ruleSlow: "Slow alert",
  ruleSlowValue: (ms: string, times: number): string =>
    `Above ${ms} ms on ${times} checks in a row`,
  ruleEarly: "Early warning",
  /** The multiplication sign `×`, not the letter x. */
  ruleEarlyValue: "1.5 × its usual p95 on 5 of 6 checks",
  rulePolicy: "Escalation policy",
  ruleMaintenance: "Maintenance",
  inWindow: (when: string): string => `In a window until ${when}`,
  nextWindow: (when: string): string => `Next window ${when}`,
  nonePlanned: "None planned",

  incidents: "Incidents",
  colIncident: "Incident",
  colStarted: "Started",
  colLasted: "Lasted",
  /** Literal lowercase, unlike every other cell in this table. */
  stillOpen: "open",
  noIncidents: "No incident so far.",
} as const;

export const TYPE_CARD = {
  checkins: "Check-ins",
  checkinHelp: "Your job calls this address when it finishes. Add /fail to report a failure.",
  copy: "Copy",
  rotate: "Rotate",
  curl: (url: string): string => `curl -fsS ${url}`,

  sslChain: "Chain",
  sslChainValue: "Valid to a public root",
  sslHostname: "Hostname",
  sslHostnameValue: "Matches",
  sslExpires: "Expires in",
  sslWarns: "Warns at",
  days: (n: number): string => `${n} days`,

  domainExpires: "Registration expires in",
  domainWarns: "Warns at",
  domainWarnsValue: "30, 14 and 7 days",
  domainAsked: "Asked",
  domainAskedValue: "Once a day",

  dnsRecord: "Record",
  dnsExpected: "Expected",
  dnsAnyAnswer: "Any answer",
  dnsLast: "Last answer",
  dnsLastFallback: "203.0.113.10",

  perfLcp: "Largest paint",
  perfCls: "Layout shift",
  perfTbt: "Blocking time",
  perfWeight: "Page weight",
  budget: (value: string): string => `budget ${value}`,
  kb: (n: number): string => `${n} KB`,
  ms: (n: number): string => `${n} ms`,

  keywordLooks: "Looks for",
  keywordPasses: "Passes when it is",
  keywordPresent: "Present",
  keywordAbsent: "Absent",
  keywordReads: "Reads",
  keywordReadsValue: "The first 1 MiB of the page",

  httpRequest: "Request",
  httpExpects: "Expects status",
  httpExpectsFallback: "200 to 399",
  httpAssert: "Assert",
  httpHeaders: "Secret headers",
  httpSealed: "sealed",
  httpNoHeaders: "None",
} as const;

export const FORM = {
  newTitle: "New monitor",
  editTitle: (name: string): string => `Edit ${name}`,
  submitNew: "Test and save",
  submitEdit: "Save changes",

  type: "What to check",
  name: "Name",
  namePlaceholder: "Shop home",
  target: "Address",
  targetPlaceholder: "https://shop.example.com/",
  targetHintEdit:
    "The address cannot change. A different address is a different monitor, with its own history.",
  targetHintNew: "A URL, host:port or hostname, depending on the type.",
  interval: "Check every",
  intervalGated: " (needs the pro plan)",
  confirm: "Alert after",
  confirmOptions: [
    ["1", "1 failing round"],
    ["2", "2 failing rounds in a row"],
    ["3", "3 failing rounds in a row"],
  ],
  period: "The job runs every",
  periodOptions: [
    ["3600", "Hour"],
    ["21600", "6 hours"],
    ["43200", "12 hours"],
    ["86400", "Day"],
    ["604800", "Week"],
  ],
  grace: "Grace before it counts as silent",
  graceOptions: [
    ["0", "None"],
    ["300", "5 minutes"],
    ["900", "15 minutes"],
    ["1800", "30 minutes"],
    ["3600", "1 hour"],
  ],
  keyword: "Text to look for",
  keywordMode: "It passes when the text is",
  keywordModeOptions: [
    ["present", "Present"],
    ["absent", "Absent"],
  ],
  method: "Method",
  methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
  expectStatus: "Expected status",
  expectStatusPlaceholder: "200-299",
  headers: "Secret headers",
  headersPlaceholder: "Authorization: Bearer …",
  headersKeep: (names: string): string => `Leave empty to keep the sealed ones (${names}). `,
  headersHint: "Sealed before they are stored. Only a probe can open them.",
  slowMs: "Warn when slower than (ms)",
  slowMsPlaceholder: "No slow alert",
  sslWarnDays: "Warn this many days before expiry",
  record: "Record type",
  records: ["A", "AAAA", "CNAME", "MX", "TXT", "NS"],
  expect: "Expected values",
  expectPlaceholder: "Empty: any answer passes",
  regions: "Check from",
  policy: "Escalation policy",
  /** A plain ASCII apostrophe in the source, unlike the rest of the copy. */
  policyDefault: "The team's default",
  group: "Group",
  noGroup: "No group",
  tags: "Tags",
  tagsPlaceholder: "prod, api",

  /** 53 §5.1 — `show: "type=…"` on the Address field. */
  targetTypes: ["http", "keyword", "tcp", "icmp", "ssl", "dns", "domain", "perf"],
} as const;

/** 53 §5.2 — "the same rules the API applies (400 invalid_field)". */
export const INVALID = {
  name: "1 to 100 characters.",
  url: "An http or https URL, without a password in it.",
  hostPort: "host:port, like db.example.com:5432.",
  host: "A hostname, like shop.example.com.",
  planLimit: (plan: string, monitors: number): string =>
    `The ${plan} plan allows ${monitors} monitors.`,
  duplicate: "This team already watches that address with this type.",
  interval: (plan: string, fastest: string): string =>
    `The ${plan} plan allows every ${fastest} at the fastest.`,
  regions: "At least two. One region alone cannot open an incident.",
  keyword: "The text to look for.",
  headers: "One per line, as Name: value. Host cannot be set.",
} as const;

export const PROBE = {
  testing: (region: string): string => `Testing from ${region}. Nothing is saved yet…`,
  failedLead: (region: string, cause: string): string =>
    `The first check failed from ${region}: ${cause}.`,
  failedRest:
    "Nothing was saved. Fix the address, or save it anyway. It is then checked on schedule and cannot page anyone until it has passed once.",
  testAgain: "Test again",
  saveAnyway: "Save anyway",
  cancel: "Cancel",
} as const;

export const TOAST = {
  savedUp: (region: string): string =>
    `Saved as up. First check passed from ${region} in 184 ms: dns 12 + tcp 31 + tls 48 + first byte 93.`,
  savedCron: "Saved. It turns up with its first check-in.",
  savedPending: "Saved as pending. Nobody is paged until it has passed once.",
  savedVersion: (version: number): string => `Saved. Version ${version}.`,
  byFile: "Managed by a file. Change the file and apply it.",
  paused: (name: string): string => `${name} is paused.`,
  resumed: (name: string): string => `${name} resumed. It turns up with its first passing check.`,
  deleted: "Deleted.",
  rotated: "New address ready. Update your job.",
} as const;

export const CONFIRM = {
  deleteText: (name: string): string =>
    `Delete ${name}? Its checks stop. Its incident history stays.`,
  deleteOk: "Delete monitor",
  rotateText: "Rotate the check-in address? The old one stops working at once.",
  rotateOk: "Rotate",
} as const;
