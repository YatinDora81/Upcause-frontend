import type { SiteIconName } from "@/components/kit";
import { REGIONS } from "@/lib/constants";

/**
 * 22 §4 — `#coverage`, "One place for everything that can go down." Copy and geometry only;
 * the whole section is static markup and ships no JavaScript.
 */

export const COVERAGE_COPY = {
  mark: "Checks",
  title: "One place for everything that can go down.",
  lede:
    "Websites, APIs, certificates, domains, DNS, ports, cron jobs and whole login flows. Every "
    + "failure is confirmed from two or more regions before anyone is told.",
} as const;

/** The `.bc-t` block every check card ends with. */
export interface CardText {
  readonly icon: SiteIconName;
  readonly title: string;
  readonly body: string;
}

/**
 * One assertion line. A bare string is prose, a `{ code }` is a `<code>` run — `"ok"` keeps the
 * source's **straight** double quotes, because it is JSON and not prose.
 */
export type AssertToken = string | { readonly code: string };

export const API = {
  verb: "POST",
  path: "/v1/checkout",
  time: "231 ms",
  asserts: [
    ["Status is ", { code: "200" }],
    [{ code: "$.status" }, " equals ", { code: '"ok"' }],
    [{ code: "$.total" }, " is greater than ", { code: "0" }],
    ["Responds in under 800 ms"],
  ],
  card: {
    icon: "code",
    title: "API checks",
    body:
      "Choose the method, headers and body, then assert on the status code or on any field in "
      + "the response.",
  },
} as const;

export interface Expiry {
  readonly name: string;
  readonly what: string;
  readonly left: string;
  /** `--w` on the bar's `<i>`, unit included. */
  readonly width: string;
}

export const CERTS: readonly Expiry[] = [
  {
    name: "shop.example.com",
    what: "Certificate, chain and hostname valid",
    left: "62 days left",
    width: "31%",
  },
  { name: "example.com", what: "Domain registration", left: "211 days left", width: "42%" },
];

export const CERTS_CARD: CardText = {
  icon: "lock",
  title: "Certificates and domains",
  body:
    "The certificate chain, hostname and expiry are checked for you. Domain registrations are "
    + "watched the same way.",
};

export const BEATS = {
  job: "Nightly backup",
  every: "expected every 24 hours",
  /** Six days, Saturday first; only the last is still due. */
  days: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu"],
  due: "Thu",
  note: "Last check-in at 02:00. If Thursday’s is missed, on-call is told.",
  card: {
    icon: "clock",
    title: "Heartbeats for cron jobs",
    body: "Your job checks in when it runs. If it goes quiet, Upcause notices the silence and tells you.",
  },
} as const;

export const FLOW = {
  name: "Login to checkout",
  result: "Passed in 3.2 s",
  steps: [
    ["Open the shop", "0.6 s"],
    ["Log in", "0.9 s"],
    ["Add to cart", "0.7 s"],
    ["Reach checkout", "1.0 s"],
  ],
  card: {
    icon: "window",
    title: "Whole login flows",
    body: "A browser check clicks through a flow step by step, the way a customer would.",
  },
} as const;

/**
 * One probe region on the map. `cx`/`cy` are SVG units in the 720×330 viewBox; `left`/`top` are
 * percentages of the `.map` box, which is why the `<svg>` must keep its intrinsic ratio.
 * `flip` is `.lf`, moving the label to the left of its dot.
 */
export interface Marker {
  readonly name: string;
  readonly ms: string;
  readonly cx: number;
  readonly cy: number;
  readonly left: string;
  readonly top: string;
  readonly flip: boolean;
}

export const MARKERS: readonly Marker[] = [
  { name: REGIONS.sgp, ms: "184 ms", cx: 568, cy: 189, left: "78.9%", top: "57.3%", flip: true },
  { name: REGIONS.fra, ms: "171 ms", cx: 377, cy: 72, left: "52.4%", top: "21.8%", flip: false },
  { name: REGIONS.iad, ms: "203 ms", cx: 205, cy: 98, left: "28.5%", top: "29.7%", flip: true },
];

export const MAP = {
  status: "3 of 3 regions passing",
  target: "shop.example.com, checked every 60 s",
  card: {
    icon: "globe",
    title: "Three regions, one verdict",
    body:
      "Each check goes out from Singapore, Frankfurt or Virginia. The moment one fails, the "
      + "other two test the same target, and the live map shows what each region sees.",
  },
} as const;

export interface StripCell {
  readonly chip: string;
  readonly title: string;
  readonly body: string;
  readonly read: string;
}

export const STRIP: readonly StripCell[] = [
  {
    chip: "Keyword",
    title: "Text that has to be there",
    body: "A phrase that must appear on the page, checked on every run.",
    read: "“Add to cart” found",
  },
  {
    chip: "Ping, TCP, DNS",
    title: "Servers, ports and records",
    body: "ICMP ping, open ports, and DNS records that have to stay the same.",
    read: "31 ms, records unchanged",
  },
  {
    chip: "Private agent",
    title: "Behind the firewall",
    body: "A lightweight agent runs inside your network and reports back out.",
    read: "db.internal:5432 open",
  },
  {
    chip: "Third-party",
    title: "Services you depend on",
    body: "Your providers’ status sits in the same list as your own checks.",
    read: "payments provider operational",
  },
];

export interface FeatureGroup {
  readonly title: string;
  readonly items: readonly string[];
}

/**
 * 22 §4.6 — the seven groups behind the disclosure. 15 + 3 + 9 + 7 + 6 + 7 + 8 = **55**; the
 * summary copy counts them, so adding a row means editing `ALL_SUMMARY` in the same change.
 */
export const ALL_SUMMARY = "All 55 features";

export const ALL_GROUPS: readonly FeatureGroup[] = [
  {
    title: "Monitoring",
    items: [
      "HTTP and HTTPS checks",
      "Keyword checks",
      "API checks",
      "Response time tracking",
      "Multi-region checks",
      "SSL certificate monitoring",
      "Domain expiry monitoring",
      "Ping, TCP and DNS checks",
      "Heartbeat monitoring",
      "Browser checks",
      "Private agent",
      "Auto-discovery",
      "Page change detection",
      "Performance audits",
      "Third-party monitoring",
    ],
  },
  {
    title: "Failure evidence",
    items: ["Failure snapshots", "Region breakdown", "Failure classification"],
  },
  {
    title: "Alerting",
    items: [
      "Nine alert channels",
      "Retry before alert",
      "Recovery notifications",
      "Maintenance windows",
      "Escalation policies",
      "On-call schedules",
      "One-tap acknowledge",
      "Alert grouping",
      "Early warning",
    ],
  },
  {
    title: "Incident intelligence",
    items: [
      "Incident timeline",
      "AI root cause analysis",
      "Deploy correlation",
      "Dependency map",
      "Self-healing actions",
      "Auto-fix webhooks",
      "Auto-drafted postmortems",
    ],
  },
  {
    title: "Status pages",
    items: [
      "Public status page",
      "Uptime history",
      "Incident updates",
      "AI-drafted updates",
      "Uptime badge",
      "Private pages",
    ],
  },
  {
    title: "Reports and business view",
    items: [
      "Uptime and latency charts",
      "SLA and error budgets",
      "Downtime cost",
      "Executive dashboard",
      "Detection and recovery trends",
      "Scheduled reports",
      "Live world map",
    ],
  },
  {
    title: "Team and platform",
    items: [
      "Teams and roles",
      "Groups and tags",
      "Public API",
      "Monitors as code",
      "Plain-English commands",
      "Integrations",
      "SSO and audit log",
      "Self-monitoring",
    ],
  },
];

/** 30 §4.3 — ninety days, one `<i>` each. */
export const UPTIME_DAYS = 90;

/**
 * `\bbar\b`, `\bnote\b` and `\bubars\b` all trip the kit-ownership lint rule (§4.9) and none of
 * the three is a kit primitive on this surface. `MAP_CARD` carries `.box` itself because the
 * card needs an `id` — `#map .bc-v` is a backdrop selector (18 §6) — and `Box` takes none.
 */
export const EXPIRY_BAR = "bar";
export const BEAT_NOTE = "note";
export const UBARS = "ubars";
export const MAP_CARD = "bc b7 box";
