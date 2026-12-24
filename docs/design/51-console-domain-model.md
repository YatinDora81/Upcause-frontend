# 51 — Console domain model, helpers, constants and engine

Source of truth: `temp/index-3.html`, `<script>` lines **359–675**.
Covers script sections **0 (settings)**, **1 (helpers)**, **2 (words and limits)**, **3 (sample data / `seed()`)**, **4 (the engine: on-call, escalation, checks, uptime)**.

Everything below is reproduced **verbatim** from the source. Where a name is referenced but defined
outside this line range (`toast`, `render`, `closeDlg`, `dlg`, `route`, `live` consumers), it is called out
as an external dependency and marked `UNCLEAR` where its contract matters.

---

## 0. Settings you may want to change (lines 359–361)

```js
/* ===== 0. Settings you may want to change ===== */
const HOME_URL = "index.html";                         // your homepage file. "Sign out" goes there.
const PRICE = { free: "$0", pro: "", business: "" };   // shown on the Plans page. Leave "" until a price is set.
```

- `HOME_URL` is the target of **"Sign out"**. In Next.js this becomes a route constant (`/` or
  `/index.html`) — UNCLEAR which, the original is a flat static file reference.
- `PRICE` is keyed by plan id. Empty string means **"Leave "" until a price is set."** — the Plans page
  must render a graceful placeholder for `""`. (The placeholder markup lives outside this range.)

```ts
type PlanId = "free" | "pro" | "business";
const PRICE: Record<PlanId, string>;
```

---

## 1. Helpers (lines 363–383) — verbatim

```js
/* ===== 1. Helpers ===== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const two = (n) => String(n).padStart(2, "0");
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const now = () => Date.now();
const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const noise = (n) => { let t = (n + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };   // the same number for the same seed
const dur = (ms) => { let s = Math.max(0, Math.round(ms / 1000)); if (s < 60) return s + " s"; const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); s %= 60; return d ? d + (d === 1 ? " day" : " days") + (h ? " " + h + " h" : "") : h ? h + " h" + (m ? " " + m + " min" : "") : m + " min" + (s ? " " + s + " s" : ""); };
const ago = (t) => { const d = now() - t; return d < 45e3 ? "just now" : d < HOUR ? Math.round(d / MIN) + " min ago" : d < DAY ? Math.round(d / HOUR) + " h ago" : Math.round(d / DAY) + " days ago"; };
const dt = (t, sec) => new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: sec ? "2-digit" : undefined, hourCycle: "h23" });
const hms = (t) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const dayS = (t) => new Date(t).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
const ymd = (d) => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
const pct = (n, d = 2) => (n == null || isNaN(n) ? "—" : n.toFixed(d) + "%");
const every = (s) => (s < 60 ? s + " s" : s < 3600 ? +(s / 60).toFixed(1) + " min" : s <= 86400 ? +(s / 3600).toFixed(1) + " h" : +(s / 86400).toFixed(1) + " days");
const hostOf = (u) => u.replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "");
const param = (k) => new URLSearchParams(location.hash.split("?")[1] || location.search).get(k) || "";
```

### Helper classification for Next.js 16 / React 19

| Helper | Pure? | Hazard | Where it may run |
|---|---|---|---|
| `$`, `$$` | no | `document` | client only; in React these should be **deleted** and replaced by refs/JSX. |
| `esc` | yes | — | anywhere. In React, **delete**: JSX escapes by default. Only needed if any `dangerouslySetInnerHTML` survives. |
| `two` | yes | — | anywhere |
| `cap` | yes | — | anywhere |
| `now` | **no** | `Date.now()` | **client only / deterministic prop.** Every call site re-derives data from wall clock. |
| `MIN`, `HOUR`, `DAY` | yes | — | anywhere. Exact values: `6e4`, `36e5`, `864e5`. |
| `reduce` | **no** | `matchMedia` at **module evaluation time** | **client only.** Must become a `useReducedMotion()`-style hook or a `useEffect`-set state; evaluating at module scope throws on the server. |
| `hash` | yes | — | anywhere. FNV-1a 32-bit, `Math.imul`, unsigned via `>>> 0`. |
| `noise` | yes | — | anywhere. Deterministic PRNG: same seed → same float in `[0,1)`. This is what makes the fake charts/checks stable. |
| `dur` | yes | — | anywhere (takes an explicit ms argument) |
| `ago` | **no** | calls `now()` | **client only** (or pass `now` in explicitly) |
| `dt` | **no** | `toLocaleString` + machine timezone + machine locale (`[]`) | **client only.** Server and browser will disagree on both locale and TZ → hydration mismatch. |
| `hms` | **no** | `toLocaleTimeString`, machine TZ/locale | **client only** |
| `dayS` | **no** | `toLocaleDateString`, machine TZ/locale | **client only** |
| `ymd` | **no** | local-time `getFullYear/getMonth/getDate` | **client only** (TZ-dependent) |
| `pct` | yes | — | anywhere. Returns the em-dash `"—"` for `null`/`NaN`. Default 2 decimals. |
| `every` | yes | — | anywhere |
| `hostOf` | yes | — | anywhere |
| `param` | **no** | `location` | **client only.** In Next.js replace with `useSearchParams()` / `useParams()`; note it reads the **hash query first** (`location.hash.split("?")[1]`) and only falls back to `location.search`. |

> **Rule for the implementer:** every component that renders the output of `now`, `ago`, `dt`, `hms`,
> `dayS`, `ymd`, `param`, or reads `reduce` must be a **client component**, and ideally should render a
> stable placeholder on the first paint (`suppressHydrationWarning` or mount-gated state) because the
> whole data set is generated relative to `Date.now()` at seed time.

---

## 2. Words and limits (lines 385–407) — verbatim constants

```js
/* ===== 2. Words and limits, from the v3 design ===== */
const REGIONS = { sgp: "Singapore", fra: "Frankfurt", iad: "Virginia" };
```

```js
const TYPES = {
  http:    ["Website or API",     "HTTP"],
  keyword: ["Text on a page",     "Keyword"],
  tcp:     ["TCP port",           "TCP"],
  icmp:    ["Ping",               "Ping"],
  ssl:     ["TLS certificate",    "SSL"],
  dns:     ["DNS record",         "DNS"],
  domain:  ["Domain expiry",      "Domain"],
  cron:    ["Cron job heartbeat", "Heartbeat"],
  perf:    ["Page speed",         "Performance"]
};
```
`TYPES[t][0]` = long human label, `TYPES[t][1]` = short badge label. **Key order matters** — it is the
order type pickers render in.

```js
const LIGHT = ["http", "keyword", "tcp", "icmp", "ssl", "dns"], WEB = ["http", "keyword"];
```
- `LIGHT` — the types the demo is allowed to "break" (`breakMonitors`).
- `WEB` — the types that have an HTTP status code (`checkAt` sets `code = 200` only for these).

```js
const CAUSE = {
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
  perf_budget: "it is over its performance budget"
};
const causeWords = (c) => CAUSE[c] || (/^http_/.test(c) ? "answered with status " + c.slice(5) : c);
```
`causeWords` handles the open-ended `http_<status>` family (`http_404`, `http_502`, …) that is **not**
in `CAUSE`; it falls through to the raw code for anything unknown.

```js
const REASON = { 404: "Not Found", 500: "Internal Server Error", 502: "Bad Gateway", 503: "Service Unavailable", 504: "Gateway Timeout" };
```

```js
const PLANS = {
  free:     { name: "Free",     monitors: 10,   min: 180, paid: 0,    evidence: 30, audit: 30,  domain: false, sso: false },
  pro:      { name: "Pro",      monitors: 100,  min: 30,  paid: 300,  evidence: 30, audit: 90,  domain: true,  sso: false },
  business: { name: "Business", monitors: 1000, min: 30,  paid: 3000, evidence: 90, audit: 730, domain: true,  sso: true  },
};
```

```js
const PLAN_ROWS = [
  ["Monitors",                        (p) => p.monitors.toLocaleString()],
  ["Fastest check",                   (p) => "Every " + every(p.min)],
  ["Channels",                        (p) => (p.paid ? "All nine" : "Six, no SMS, WhatsApp or calls")],
  ["SMS, WhatsApp and calls a month", (p) => p.paid.toLocaleString()],
  ["Evidence kept",                   (p) => p.evidence + " days"],
  ["Status page on your own domain",  (p) => (p.domain ? "Yes" : "No")],
  ["Single sign-on (OIDC)",           (p) => (p.sso ? "Yes" : "No")],
  ["Audit log search",                (p) => (p.audit > 365 ? "2 years" : p.audit + " days")]
];
```
Row order is the Plans table row order. `toLocaleString()` on numbers is **locale-dependent**
(`1000` → `"1,000"` in en-US, `"1.000"` in de-DE) → **client-only or force a locale**.

```js
const IVS = [[30, "30 seconds"], [60, "1 minute"], [180, "3 minutes"], [300, "5 minutes"], [600, "10 minutes"]];
```
Interval picker options: `[seconds, label]`. Options below `plan().min` are presumably disabled
(gating logic lives outside this range — UNCLEAR).

```js
const KIND_CH    = { slack_app: "slack", discord: "discord", telegram_chat: "telegram", webhook: "webhook" };
const KIND_LABEL = { slack_app: "Slack", discord: "Discord", telegram_chat: "Telegram group", webhook: "Webhook" };
const CH_ICON    = { email: "mail", push: "bell", slack: "hash", discord: "headset", telegram: "send", webhook: "hook", sms: "bubble", whatsapp: "bubble", call: "phone" };
const PROVIDER   = { email: "smtp1", push: "fcm", slack: "slack", discord: "discord", telegram: "telegram", webhook: "webhook", sms: "twilio1", whatsapp: "twilio1", call: "twilio1" };
const PAID = ["sms", "whatsapp", "call"], PCH = ["push", "email", "telegram", "sms", "whatsapp", "call"];
const RANK = { viewer: 1, member: 2, admin: 3, owner: 4 };
const VIA  = { console: "in the console", api: "through the API", slack: "from Slack", telegram: "from Telegram", call: "by pressing 1 on the call", link: "from the link in a message", assistant: "through the assistant" };
const LABEL = { monitors: "Monitors", incidents: "Incidents", maintenance: "Maintenance", "on-call": "On-call", integrations: "Integrations", "status-pages": "Status pages", insights: "Insights", assistant: "Assistant", settings: "Settings" };
const NAV = [
  ["Monitoring", [["monitors", "pulse"], ["incidents", "bell"], ["maintenance", "clock"]]],
  ["Response",   [["on-call", "users"], ["integrations", "plug"]]],
  ["Share",      [["status-pages", "page"], ["insights", "chart"]]],
  ["Workspace",  [["assistant", "spark"], ["settings", "gear"]]]
];
```

Notes:
- `PAID` = channels that consume the monthly quota and are blocked on Free.
- `PCH` = the **personal** channels a user may be targeted on (note: **no** `slack`/`discord`/`webhook`;
  those only come from integrations). Order is the order the channel picker renders in.
- `CH_ICON` maps channel → icon id; `sms` and `whatsapp` share the `bubble` icon.
- `RANK` drives `can()` / `need()` — numeric comparison, so `owner ≥ admin ≥ member ≥ viewer`.
- `NAV` is `[sectionTitle, [[pageId, iconId], …]]`; `LABEL[pageId]` gives the visible link text.
  The nine `LABEL` keys are exactly the nine `NAV` page ids, in the same order.

---

## 3. The `ui` state object and module-level mutable state (lines 410–412)

```js
const ui = { via: "console", n: 0, q: "", ms: "all", mt: "all", mg: "all", is: "all", range: "24h", creg: "all", days: 30, evr: "", av: "all", chat: [], code: {}, tries: {}, draft: null, first: "", pendingMon: null };
let db, pendingYes = null;
const nid = (p) => p + "_" + ++db.seq;
```

```ts
interface UiState {
  /** How the current actor is acting; written into every audit row. */
  via: ViaCode;                  // "console"
  /** Tick counter; `tick()` re-renders the monitors page every 30th tick. */
  n: number;                     // 0
  /** Global/monitor search query. */
  q: string;                     // ""
  /** Monitors page: status filter. "all" | MonitorStatus */
  ms: "all" | MonitorStatus;     // "all"
  /** Monitors page: type filter. "all" | MonitorType */
  mt: "all" | MonitorType;       // "all"
  /** Monitors page: group filter. "all" | Group["id"] */
  mg: "all" | string;            // "all"
  /** Incidents page: state filter. "all" | IncidentState */
  is: "all" | IncidentState;     // "all"
  /** Chart range key, one of RANGES. */
  range: RangeKey;               // "24h"
  /** Chart region filter: "all" or a RegionId. */
  creg: "all" | RegionId;        // "all"
  /** Uptime window in days (insights / uptime widget). */
  days: number;                  // 30
  /** Evidence / checks region filter (UNCLEAR: exact consumer is outside 359–675). */
  evr: string;                   // ""
  /** Audit-log "via" filter: "all" | ViaCode (UNCLEAR, consumer outside range). */
  av: "all" | ViaCode;           // "all"
  /** Assistant transcript. UNCLEAR: element shape is defined outside this range. */
  chat: unknown[];               // []
  /** Verification codes keyed by contact/target id. */
  code: Record<string, string>;  // {}
  /** Attempt counters keyed by the same ids as `code`. */
  tries: Record<string, number>; // {}
  /** In-flight form draft (monitor/policy/window wizard). */
  draft: unknown | null;         // null
  /** First-run / onboarding marker. */
  first: string;                 // ""
  /** Monitor awaiting confirmation before creation. */
  pendingMon: unknown | null;    // null
}
```

Module-level mutable singletons:

```ts
let db: Db;                      // assigned by seed()
let pendingYes: (() => void) | null;  // confirm-dialog continuation (UNCLEAR: shape set outside range)
const nid = (p: string) => `${p}_${++db.seq}`;   // MUTATES db.seq
```

`nid` is **impure and order-dependent** — in React it must only run inside event handlers/reducers,
never during render, or ids will drift between renders and between server and client.

---

## 4. Entity types (derived from `seed()` and the engine)

### 4.1 Scalar / enum unions

```ts
type RegionId      = "sgp" | "fra" | "iad";
type MonitorType   = "http" | "keyword" | "tcp" | "icmp" | "ssl" | "dns" | "domain" | "cron" | "perf";
/** The six types that `breakMonitors` accepts. */
type LightType     = "http" | "keyword" | "tcp" | "icmp" | "ssl" | "dns";
/** The two types that carry an HTTP status code. */
type WebType       = "http" | "keyword";

type MonitorStatus = "up" | "down" | "degraded" | "suspect" | "pending";
/** `mstat()` adds a sixth, derived value. */
type DisplayStatus = MonitorStatus | "paused";

type Severity      = "critical" | "warning";
type IncidentState = "open" | "acknowledged" | "resolved";   // from istate()

type KnownCause =
  | "timeout" | "dns" | "nxdomain" | "connect" | "tls" | "tls_chain" | "tls_hostname"
  | "cert_expiring" | "domain_expiring" | "keyword_missing" | "keyword_present"
  | "assert_failed" | "no_reply" | "dns_mismatch" | "no_checkin" | "job_failed"
  | "slow" | "degrading" | "perf_budget";
/** Open-ended: `http_404`, `http_500`, `http_502`, `http_503`, `http_504`, … */
type HttpCause     = `http_${number}`;
type CauseCode     = KnownCause | HttpCause;

type ChannelId     = "email" | "push" | "slack" | "discord" | "telegram" | "webhook" | "sms" | "whatsapp" | "call";
/** The subset a *person* can be targeted on, in picker order. */
type PersonalChannel = "push" | "email" | "telegram" | "sms" | "whatsapp" | "call";
type PaidChannel   = "sms" | "whatsapp" | "call";
type ProviderId    = "smtp1" | "fcm" | "slack" | "discord" | "telegram" | "webhook" | "twilio1";

type Role          = "viewer" | "member" | "admin" | "owner";
type PlanId        = "free" | "pro" | "business";
type ViaCode       = "console" | "api" | "slack" | "telegram" | "call" | "link" | "assistant";
/** `db.audit` also contains `via: "code"` (seeded row for key_1), which is NOT a key of VIA. */
type AuditVia      = ViaCode | "code";
type PageId        = "monitors" | "incidents" | "maintenance" | "on-call" | "integrations"
                   | "status-pages" | "insights" | "assistant" | "settings";
type IntegrationKind = "slack_app" | "discord" | "telegram_chat" | "webhook";
type RangeKey      = "6h" | "24h" | "7d" | "30d";
/** Epoch milliseconds. `Outage.to` may be `Infinity`. */
type Ms = number;
```

> **UNCLEAR:** `CAUSE` also lists `degrading` and `perf_budget`, which never appear in seed data; they
> are presumably produced by the perf monitor path defined outside this range.

### 4.2 Monitor

Field defaults come from `mk()` (line 417); every seeded monitor spreads over them.

```ts
interface Monitor {
  id: string;                 // "m_42" …
  name: string;               // "Shop home"
  type: MonitorType;
  /** URL, "host:port", bare hostname, IP, or "" for cron heartbeats. */
  target: string;
  /** Check interval in SECONDS (30 | 60 | 180 | 300 | 600 | 86400). */
  interval: number;

  // ---- mk() defaults ----
  timeout: number;            // default 10 (SECONDS; `checkAt` multiplies by 1000)
  regions: RegionId[];        // default ["sgp","fra","iad"]; [] for cron
  quorum: number;             // default 2 — regions that must agree before an incident opens
  confirm: number;            // default 1 — UNCLEAR: not read anywhere in 359–675
  spec: MonitorSpec;          // default {}
  tags: string[];             // default []
  group: string;              // default "" — Group["id"] or ""
  policy: string;             // default "" — Policy["id"] or "" (falls back to defPol())
  status: MonitorStatus;      // default "up"
  since: Ms;                  // default T0 - 11*DAY — when the current status began
  paused: boolean;            // default false
  managed: "console" | "code";// default "console"
  key: string;                // default "" — heartbeat slug, e.g. "nightly-backup"
  base: Partial<Record<RegionId, number>>;  // default { sgp:184, fra:171, iad:203 } — baseline ms
  outages: Outage[];          // default []
  created: Ms;                // default T0 - 120*DAY
  version: number;            // default 1

  // ---- runtime-only ----
  /** A pinned extra check appended by `checksOf`. Set outside this range. */
  first?: Check;
  /** Only on the `imon()` fallback object for a deleted monitor. */
  gone?: true;
}
```

```ts
interface Outage {
  from: Ms;
  /** `Infinity` while still open. */
  to: Ms | typeof Infinity;
  cause: CauseCode;
  sev: Severity;
  /** true only for outages created live by the demo engine (openIncident / breakMonitors). */
  live?: boolean;
}
```

```ts
interface MonitorSpec {
  // http / keyword
  method?: "GET" | "POST";          // only these two appear in seed data
  expect_status?: string;           // "200" — a STRING, not a number
  asserts?: Assertion[];
  headers?: string[];               // header NAMES only, e.g. ["Authorization"]
  has_body?: boolean;
  slow_ms?: number;                 // 1500 | 800
  slow_for?: number;                // 3 — consecutive slow checks before a warning
  early_warning?: boolean;
  // keyword
  keyword?: string;                 // "Add to cart"
  keyword_mode?: "present" | "absent";
  // ssl / domain
  ssl_warn_days?: number;           // 14
  expiry_days?: number;             // 62 (ssl) | 211 (domain)
  // dns
  record?: string;                  // "A"
  expect?: string[];                // ["203.0.113.10"]
  // cron
  grace_s?: number;                 // 1800
  checkin_rev?: number;             // 1
  // perf
  budget?: PerfBudget;
  perf?: PerfSample;
}

interface Assertion {
  source: "json";                   // only "json" appears in seed data
  path: string;                     // "$.status", "$.total"
  op: "eq" | "gt";                  // only these appear in seed data
  value: string;                    // "ok", "0" — always a STRING
}

interface PerfBudget { lcp_ms: number; cls_x1000: number; tbt_ms: number; }
interface PerfSample extends PerfBudget { weight_kb: number; }
```

### 4.3 Group

```ts
interface Group {
  id: string;   // "g_1"
  name: string; // "Shop"
  key: string;  // "shop" — url/slug key
}
```

### 4.4 Incident

```ts
interface Incident {
  id: string;                 // "inc_7"
  /** Monitor["id"]. May point at a deleted monitor — see `imon()`. */
  monitor: string;
  /** Denormalised monitor name, written by seed() and openIncident(). */
  name: string;
  cause: CauseCode;
  severity: Severity;         // I() default "critical"
  /** Per-region confirmation votes. Empty {} for warnings. */
  votes: Partial<Record<RegionId, CauseCode>>;
  /** Alert-group id. Seed uses "grp_" + id.slice(4); runtime uses nid("grp"). */
  group: string;
  /** true for the incident that owns the notification ledger of its group. */
  lead: boolean;
  /** Policy["id"] — written by seed() from polOfMon(), or inherited from the group leader. */
  policy: string;

  // ---- timeline (all epoch ms) ----
  started: Ms;                // when the outage began
  detected: Ms;               // when the checker noticed
  paged?: Ms;                 // when step 0 fired (seed only; seedLedger falls back to detected+2000)
  acked?: Ms;
  /** User["id"], or null when acknowledged from Slack (no identified human). */
  ack_by?: string | null;
  ack_via?: ViaCode;
  resolved?: Ms;

  // ---- grouping bookkeeping, set by openIncident() only ----
  gkey?: string;              // m.group || m.id
  gopened?: Ms;               // when the alert group opened (5-minute join window)

  // ---- escalation cursor, set by fire() ----
  step?: number;              // index into stepsFor(policy, severity)
  stepAt?: Ms;                // when that step fired
}
```

### 4.5 Check (synthetic)

```ts
interface Check {
  at: Ms;                     // the slot timestamp
  region: RegionId;
  ok: boolean;
  /** "" when ok; otherwise the outage cause code. */
  error: "" | CauseCode;
  /** 200 for WEB types when ok, the parsed http_NNN status when failing, else 0. */
  code: number;
  total: number;              // ms
  dns: number;                // ms, round(total * 0.065)
  tcp: number;                // ms, round(total * 0.168)
  tls: number;                // ms, round(total * 0.261) or 0
  ttfb: number;               // ms, max(0, total - dns - tcp - tls)
  kind: "scheduled" | "confirm";
}
```

### 4.6 Policy, step, target

```ts
interface Policy {
  id: string;        // "pol_5", "pol_1"
  name: string;      // "Checkout", "Default"
  default: boolean;  // exactly one is true in seed data (pol_1)
  /** How many times the whole route repeats. 0 = never. UNCLEAR: not read in 359–675. */
  repeat: number;
  steps: PolicyStep[];
}

interface PolicyStep {
  /** Seconds to wait BEFORE the next step runs (0 on the first step, 300 thereafter). */
  wait: number;
  /** Present and "warning" only on warning-route steps; absent on critical steps. */
  sev?: "warning";
  targets: TargetGroup[];
}

interface TargetGroup {
  kind: "integration" | "schedule" | "user";
  /** Integration["id"] | Schedule["id"] | User["id"] */
  id: string;
  /** Only meaningful for kind "schedule" and "user". Omitted ⇒ ["push","email"]. */
  channels?: PersonalChannel[];
}
```

### 4.7 Schedule, override, shift

```ts
interface Schedule {
  id: string;          // "sch_3"
  name: string;        // "Primary"
  /** IANA timezone, seeded from Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC". */
  tz: string;
  /** "YYYY-MM-DD" local date string from ymd(). Parsed as `new Date(start + "T00:00:00")`. */
  start: string;
  /** Handoff time, MINUTES from local midnight. 540 = 09:00. */
  handoff: number;
  /** Rotation length in days. 7 = weekly. */
  days: number;
  /** User ids, in rotation order. */
  members: string[];
  overrides: Override[];
}

interface Override {
  id: string;   // "ovr_1"
  user: string; // User["id"]
  from: Ms;
  to: Ms;
}

/** Return value of rota() / shiftAt(). */
interface Shift {
  user: string;
  from: Ms;
  to: Ms;
  /** Present and true only when the shift came from an Override. */
  override?: true;
}
```

### 4.8 Integration

```ts
interface Integration {
  id: string;             // "int_2"
  kind: IntegrationKind;  // "slack_app" | "discord" | "webhook" (telegram_chat is supported but unseeded)
  name: string;           // "#incidents"
  /** Secondary line in the UI: channel name or host. */
  hint: string;           // "#incidents", "discord.com", "hooks.example.com"
}
```

### 4.9 MaintenanceWindow

```ts
interface MaintenanceWindow {
  id: string;                                       // "mw_1"
  scope: "all" | "group" | "monitor" | "tag";
  /** Scope id: "" for "all", Group["id"], Monitor["id"], or a tag string. */
  sid: string;
  from: Ms;
  to: Ms;
  repeat: "" | "daily" | "weekly" | "monthly";      // "" / undefined = one-off
  tz: string;                                       // machine timezone
  note: string;                                     // "Weekly deploy window"
}

/** Return value of winNow(). */
interface WindowOccurrence extends MaintenanceWindow {
  state: "ended" | "active" | "upcoming";
}
```

### 4.10 StatusPage, component, domain, update

```ts
interface StatusPage {
  id: string;          // "sp_1"
  slug: string;        // "example-shop"
  title: string;       // "Example Shop"
  published: boolean;
  subscribers: number; // 128
  components: StatusComponent[];
  domains: StatusDomain[];
  updates: Update[];   // newest first
}

interface StatusComponent {
  name: string;        // "Website", "Checkout API"
  monitor: string;     // Monitor["id"]
}

interface StatusDomain {
  id: string;          // "dom_1"
  host: string;        // "status.example.com"
  state: "live" | "pending" | "failed";  // only "live" is seeded — the other two are UNCLEAR/inferred
  token: string;       // "uptime-verify=9f2c41d07ab35e68" — the full TXT record value
}

interface Update {
  id: string;          // "upd_2"
  state: "investigating" | "identified" | "monitoring" | "resolved";
  // only "investigating" and "resolved" are seeded; the middle two are inferred — UNCLEAR
  title: string;
  body: string;
  at: Ms;
}
```

### 4.11 TeamMember (user), contact method, team

```ts
/** Called `users` in db; "TeamMember" in the UI. */
interface TeamMember {
  id: string;     // "u_17"
  name: string;   // "Priya Nair"
  email: string;  // "priya@example.com"
  role: Role;
}

interface ContactMethod {
  id: string;                               // "cm_1"
  user: string;                             // TeamMember["id"]
  kind: "phone" | "push" | "telegram";      // telegram is supported by targetsFor but unseeded
  /** E.164 number for "phone", opaque device token for "push". */
  address: string;
  label: string;                            // "Mobile", "Priya's phone", "Work phone"
  /** UNVERIFIED CONTACTS ARE NEVER USED FOR PAGING. */
  verified: boolean;
}

interface Team {
  id: string;          // "t_9"
  name: string;        // "Example Shop"
  plan: PlanId;        // "pro"
  assistant: boolean;  // true — assistant feature flag
  /** Paid messages already sent this month; compared against PLANS[plan].paid. */
  paid_sent: number;   // 6
  tokens: number;      // 12400 — assistant token budget used
}
```

### 4.12 AuditEntry, ApiKey, Report, Notification

```ts
interface AuditEntry {
  at: Ms;
  /** TeamMember["id"] or ApiKey["id"] — resolved by actorName(). */
  actor: string;
  via: AuditVia;
  /** Dotted verb. Seeded: monitor.create, monitor.update, policy.put, window.create,
   *  status_page.update, member.invite, api_key.create. */
  action: string;
  /** Free-form object reference: an id, a name, or an email. */
  object: string;
  /** Always "203.0.113.24" in the demo (defaulted by the .map() in seed()). */
  ip: string;
}

interface ApiKey {
  id: string;                                 // "key_1"
  name: string;                               // "CI pipeline"
  scopes: Array<"read" | "write" | "admin">;
  created: Ms;
  used: Ms;                                   // last used
}

interface Report {
  id: string;             // "rep_1"
  cadence: "weekly";      // only "weekly" seeded; "daily"/"monthly" plausible — UNCLEAR
  tz: string;
  /** Minutes from local midnight. 540 = 09:00. */
  send_at: number;
  recipients: string[];   // email addresses
  last: Ms;               // last send time
}

/** A row of the notification ledger, written BEFORE the send. */
interface Notification {
  id: string;                 // nid("ntf")
  /** Incident["group"] — the alert group this row belongs to. */
  grp: string;
  kind: "down" | "up";
  /** 0 for warnings and for every recovery row; otherwise escalation step index + 1. */
  step: number;
  // ---- one of these three identifies the recipient (spread in from targetsFor) ----
  user?: string;              // TeamMember["id"]
  contact?: string;           // ContactMethod["id"]
  integration?: string;       // Integration["id"]
  channel: ChannelId;
  /** Masked address: "p…@example.com", "…0142", or the contact label / integration name. */
  hint: string;
  /** "" when skipped, otherwise PROVIDER[channel]. */
  provider: ProviderId | "";
  status: "sent" | "skipped";
  /** "" when sent; "plan" when the plan has no paid channels; "quota" when the monthly cap is hit. */
  reason: "" | "plan" | "quota";
  at: Ms;                     // when the row was written
  /** 0 when skipped; otherwise at + 300 + round(noise(db.seq) * 1500) for "down",
   *  or at + 400 for "up". */
  sent_at: Ms;
}

/** The resolved target shape produced by targetsFor(); spread into Notification. */
interface ResolvedTarget {
  user?: string;
  contact?: string;
  integration?: string;
  channel: ChannelId;
  hint: string;
}
```

### 4.13 Heartbeat (cron) beat

```ts
interface Beat {
  at: Ms;
  /** true when the beat predates the monitor's creation (render as an empty slot). */
  none: boolean;
  ok: boolean;
}
```

### 4.14 Plan

```ts
interface Plan {
  name: string;      // "Free" | "Pro" | "Business"
  monitors: number;  // 10 | 100 | 1000
  /** Fastest allowed interval, in SECONDS. */
  min: number;       // 180 | 30 | 30
  /** Paid messages allowed per month. 0 disables SMS/WhatsApp/calls entirely. */
  paid: number;      // 0 | 300 | 3000
  evidence: number;  // days of check evidence retained
  audit: number;     // days of audit log retained
  domain: boolean;   // custom status-page domain allowed
  sso: boolean;      // OIDC single sign-on allowed
}
```

### 4.15 Top-level `db`

```ts
interface Db {
  /** Monotonic id counter used by nid(). Seeded at 100. */
  seq: number;
  /** Incident counter used by openIncident ("inc_" + ++incN). Seeded at 7. */
  incN: number;
  /** Monitor counter. Seeded at 60. UNCLEAR: not consumed in 359–675. */
  monN: number;
  /** Current user id: "u_17". */
  me: string;
  /** SSO configuration, null when not set up. UNCLEAR: shape defined outside this range. */
  sso: unknown | null;
  notifs: Notification[];
  team: Team;
  users: TeamMember[];
  contacts: ContactMethod[];
  groups: Group[];
  integrations: Integration[];
  schedules: Schedule[];
  policies: Policy[];
  monitors: Monitor[];
  /** Newest first. */
  incidents: Incident[];
  windows: MaintenanceWindow[];
  pages: StatusPage[];
  reports: Report[];
  keys: ApiKey[];
  /** Newest first (audit() unshifts). */
  audit: AuditEntry[];
}
```

---

## 5. `seed()` — the sample data (lines 409–492) verbatim

> **In production each list comes from the API (`GET /v1/...`).** (Author's own comment, line 409.)

```js
/* ===== 3. Sample data. In production each list comes from the API (GET /v1/...). ===== */
const ui = { via: "console", n: 0, q: "", ms: "all", mt: "all", mg: "all", is: "all", range: "24h", creg: "all", days: 30, evr: "", av: "all", chat: [], code: {}, tries: {}, draft: null, first: "", pendingMon: null };
let db, pendingYes = null;
const nid = (p) => p + "_" + ++db.seq;

function seed() {
  const T0 = now(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const at = (d, t) => { const x = new Date(T0 - d * DAY), p = t.split(":").map(Number); x.setHours(p[0], p[1], p[2] || 0, 0); return x.getTime(); };
  const mk = (o) => ({ timeout: 10, regions: ["sgp", "fra", "iad"], quorum: 2, confirm: 1, spec: {}, tags: [], group: "", policy: "", status: "up", since: T0 - 11 * DAY, paused: false, managed: "console", key: "", base: { sgp: 184, fra: 171, iad: 203 }, outages: [], created: T0 - 120 * DAY, version: 1, ...o });
  const mon0 = new Date(T0 - 70 * DAY); mon0.setDate(mon0.getDate() - ((mon0.getDay() + 6) % 7));
  const sat = new Date(T0); sat.setDate(sat.getDate() + ((6 - sat.getDay() + 7) % 7 || 7)); sat.setHours(2, 0, 0, 0);
  const lastMon = new Date(T0); lastMon.setDate(lastMon.getDate() - ((lastMon.getDay() + 6) % 7)); lastMon.setHours(9, 0, 0, 0); if (lastMon.getTime() > T0) lastMon.setDate(lastMon.getDate() - 7);
  const I = (id, monitor, cause, o) => ({ id, monitor, cause, severity: "critical", votes: {}, group: "grp_" + id.slice(4), lead: true, ...o });
  const v3 = (c) => ({ sgp: c, fra: c, iad: c });
  db = {
    seq: 100, incN: 7, monN: 60, me: "u_17", sso: null, notifs: [],
    team: { id: "t_9", name: "Example Shop", plan: "pro", assistant: true, paid_sent: 6, tokens: 12400 },
    users: [{ id: "u_17", name: "Priya Nair", email: "priya@example.com", role: "owner" }, { id: "u_23", name: "Leon Bauer", email: "leon@example.com", role: "admin" }, { id: "u_31", name: "Amara Okafor", email: "amara@example.com", role: "member" }, { id: "u_40", name: "Finance", email: "finance@example.com", role: "viewer" }],
    contacts: [
      { id: "cm_1", user: "u_17", kind: "phone", address: "+14155550142", label: "Mobile", verified: true },
      { id: "cm_2", user: "u_17", kind: "push", address: "device-1", label: "Priya's phone", verified: true },
      { id: "cm_3", user: "u_23", kind: "push", address: "device-2", label: "Leon's phone", verified: true },
      { id: "cm_4", user: "u_23", kind: "phone", address: "+4915155501234", label: "Mobile", verified: true },
      { id: "cm_5", user: "u_17", kind: "phone", address: "+14155550199", label: "Work phone", verified: false },
    ],
    groups: [{ id: "g_1", name: "Shop", key: "shop" }, { id: "g_2", name: "Internal", key: "internal" }],
    integrations: [{ id: "int_2", kind: "slack_app", name: "#incidents", hint: "#incidents" }, { id: "int_3", kind: "discord", name: "Discord on-call", hint: "discord.com" }, { id: "int_4", kind: "webhook", name: "Ops webhook", hint: "hooks.example.com" }],
    schedules: [{ id: "sch_3", name: "Primary", tz, start: ymd(mon0), handoff: 540, days: 7, members: ["u_23", "u_31", "u_17"], overrides: [{ id: "ovr_1", user: "u_17", from: sat.getTime() - 8 * HOUR, to: sat.getTime() + 6 * HOUR }] }],
    policies: [
      { id: "pol_5", name: "Checkout", default: false, repeat: 1, steps: [
        { wait: 0, sev: "warning", targets: [{ kind: "integration", id: "int_2" }] },
        { wait: 300, targets: [{ kind: "schedule", id: "sch_3", channels: ["push", "email", "whatsapp"] }, { kind: "integration", id: "int_2" }, { kind: "integration", id: "int_3" }] },
        { wait: 300, targets: [{ kind: "user", id: "u_17", channels: ["call", "sms"] }] },
        { wait: 300, targets: [{ kind: "user", id: "u_17", channels: ["call"] }, { kind: "user", id: "u_23", channels: ["call"] }, { kind: "integration", id: "int_2" }] }] },
      { id: "pol_1", name: "Default", default: true, repeat: 0, steps: [
        { wait: 0, sev: "warning", targets: [{ kind: "integration", id: "int_2" }] },
        { wait: 300, targets: [{ kind: "schedule", id: "sch_3", channels: ["push", "email"] }, { kind: "integration", id: "int_2" }] }] },
    ],
    monitors: [
      mk({ id: "m_42", name: "Shop home", type: "http", target: "https://shop.example.com/", interval: 60, group: "g_1", tags: ["prod"], spec: { method: "GET", slow_ms: 1500, slow_for: 3, early_warning: true } }),
      mk({ id: "m_43", name: "Shop checkout", type: "keyword", target: "https://shop.example.com/cart", interval: 60, group: "g_1", tags: ["prod"], spec: { method: "GET", keyword: "Add to cart", keyword_mode: "present" }, base: { sgp: 212, fra: 190, iad: 226 } }),
      mk({ id: "m_44", name: "checkout-api", type: "http", target: "https://api.example.com/v1/checkout", interval: 30, group: "g_1", policy: "pol_5", tags: ["prod", "api"], spec: { method: "POST", expect_status: "200", asserts: [{ source: "json", path: "$.status", op: "eq", value: "ok" }, { source: "json", path: "$.total", op: "gt", value: "0" }], headers: ["Authorization"], has_body: true, slow_ms: 800, slow_for: 3 }, base: { sgp: 231, fra: 204, iad: 248 } }),
      mk({ id: "m_45", name: "Database port", type: "tcp", target: "db.example.com:5432", interval: 60, group: "g_2", base: { sgp: 31, fra: 28, iad: 35 } }),
      mk({ id: "m_46", name: "Gateway", type: "icmp", target: "203.0.113.9", interval: 60, group: "g_2", base: { sgp: 31, fra: 12, iad: 44 } }),
      mk({ id: "m_47", name: "Shop certificate", type: "ssl", target: "shop.example.com:443", interval: 600, spec: { ssl_warn_days: 14, expiry_days: 62 }, base: { sgp: 96, fra: 88, iad: 104 } }),
      mk({ id: "m_48", name: "Apex DNS", type: "dns", target: "example.com", interval: 300, spec: { record: "A", expect: ["203.0.113.10"] }, base: { sgp: 12, fra: 9, iad: 14 } }),
      mk({ id: "m_49", name: "example.com domain", type: "domain", target: "example.com", interval: 86400, regions: ["fra"], quorum: 1, spec: { expiry_days: 211 } }),
      mk({ id: "m_58", name: "Nightly backup", type: "cron", target: "", interval: 86400, regions: [], quorum: 1, group: "g_2", managed: "code", key: "nightly-backup", spec: { grace_s: 1800, checkin_rev: 1 } }),
      mk({ id: "m_50", name: "Home page speed", type: "perf", target: "https://shop.example.com/", interval: 86400, regions: ["fra"], quorum: 1, spec: { budget: { lcp_ms: 2500, cls_x1000: 100, tbt_ms: 300 }, perf: { lcp_ms: 1840, cls_x1000: 40, tbt_ms: 120, weight_kb: 1320 } } }),
      mk({ id: "m_51", name: "Staging site", type: "http", target: "https://staging.example.com/", interval: 300, paused: true, status: "pending", spec: { method: "GET" } }),
      mk({ id: "m_52", name: "New landing page", type: "http", target: "https://shop.example.com/launch", interval: 180, status: "pending", since: T0 - 2 * HOUR, created: T0 - 2 * HOUR, spec: { method: "GET" }, outages: [{ from: T0 - 2 * HOUR, to: Infinity, cause: "http_404", sev: "critical" }] }),
    ],
    incidents: [
      I("inc_7", "m_44", "http_502", { started: at(11, "03:01:07"), detected: at(11, "03:01:14"), paged: at(11, "03:01:36"), acked: at(11, "03:07:19"), ack_by: "u_17", ack_via: "call", resolved: at(11, "03:07:38"), votes: v3("http_502") }),
      I("inc_6", "m_42", "slow", { severity: "warning", started: at(19, "14:00:07"), detected: at(19, "14:02:07"), resolved: at(19, "14:09:07") }),
      I("inc_5", "m_58", "no_checkin", { started: at(25, "02:00:41"), detected: at(25, "02:30:45"), acked: at(25, "02:41:10"), ack_by: "u_23", ack_via: "console", resolved: at(25, "03:10:02") }),
      I("inc_4", "m_44", "timeout", { started: at(33, "12:03:20"), detected: at(33, "12:03:40"), acked: at(33, "12:05:10"), ack_by: null, ack_via: "slack", resolved: at(33, "12:09:08"), votes: v3("timeout"), group: "grp_2", lead: false }),
      I("inc_3", "m_43", "timeout", { started: at(33, "12:03:11"), detected: at(33, "12:03:31"), acked: at(33, "12:05:10"), ack_by: null, ack_via: "slack", resolved: at(33, "12:09:08"), votes: v3("timeout"), group: "grp_2", lead: false }),
      I("inc_2", "m_42", "timeout", { started: at(33, "12:03:07"), detected: at(33, "12:03:27"), acked: at(33, "12:05:10"), ack_by: null, ack_via: "slack", resolved: at(33, "12:09:07"), votes: v3("timeout") }),
      I("inc_1", "m_47", "cert_expiring", { severity: "warning", started: at(47, "09:10:00"), detected: at(47, "09:10:02"), resolved: at(45, "16:20:00") }),
    ],
    windows: [{ id: "mw_1", scope: "group", sid: "g_1", from: sat.getTime(), to: sat.getTime() + HOUR, repeat: "weekly", tz, note: "Weekly deploy window" }],
    pages: [{ id: "sp_1", slug: "example-shop", title: "Example Shop", published: true, subscribers: 128,
      components: [{ name: "Website", monitor: "m_42" }, { name: "Checkout API", monitor: "m_44" }],
      domains: [{ id: "dom_1", host: "status.example.com", state: "live", token: "uptime-verify=9f2c41d07ab35e68" }],
      updates: [
        { id: "upd_2", state: "resolved", title: "Errors at checkout", body: "Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back.", at: at(11, "03:12:00") },
        { id: "upd_1", state: "investigating", title: "Errors at checkout", body: "We are looking into errors at checkout. Some orders may fail.", at: at(11, "03:04:00") }] }],
    reports: [{ id: "rep_1", cadence: "weekly", tz, send_at: 540, recipients: ["priya@example.com", "finance@example.com"], last: lastMon.getTime() }],
    keys: [{ id: "key_1", name: "CI pipeline", scopes: ["read", "write", "admin"], created: T0 - 60 * DAY, used: T0 - 2 * HOUR }, { id: "key_2", name: "Grafana", scopes: ["read"], created: T0 - 31 * DAY, used: T0 - 4 * MIN }],
    audit: [
      { at: T0 - 2 * HOUR, actor: "u_17", via: "console", action: "monitor.create", object: "m_52" },
      { at: T0 - 26 * HOUR, actor: "key_1", via: "code", action: "monitor.update", object: "m_58" },
      { at: at(5, "16:12:00"), actor: "u_17", via: "console", action: "policy.put", object: "Checkout" },
      { at: at(6, "10:40:00"), actor: "u_23", via: "console", action: "window.create", object: "mw_1" },
      { at: at(8, "11:05:00"), actor: "u_17", via: "assistant", action: "monitor.update", object: "m_51" },
      { at: at(11, "03:12:00"), actor: "u_17", via: "console", action: "status_page.update", object: "upd_2" },
      { at: at(20, "09:30:00"), actor: "u_17", via: "console", action: "member.invite", object: "amara@example.com" },
      { at: at(31, "15:02:00"), actor: "u_23", via: "api", action: "api_key.create", object: "key_2" },
    ].map((a) => ({ ip: "203.0.113.24", ...a })),
  };
  db.incidents.forEach((i) => { const m = mon(i.monitor); i.name = m.name; i.policy = polOfMon(m).id; m.outages.push({ from: i.started, to: i.resolved, cause: i.cause, sev: i.severity }); });
  [...db.incidents].reverse().filter((i) => i.lead).forEach(seedLedger);
}
```

### seed() — browser-only / non-deterministic parts

**`seed()` can never run on the server.** Everything it produces is relative to `Date.now()` and the
machine's timezone:

- `T0 = now()` — all `created`, `since`, `used`, `from`, `to` are offsets from `T0`.
- `tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"` — the machine timezone, stored on
  `schedules[].tz`, `windows[].tz`, `reports[].tz`.
- `at(d, t)` — "`d` days ago at local wall-clock `t`": builds `new Date(T0 - d*DAY)` then
  `setHours(...)` in **local time**.
- `mon0` — the Monday of the week 70 days ago (`(getDay()+6)%7` back-shifts to Monday).
- `sat` — the **next** Saturday at local 02:00. `((6 - getDay() + 7) % 7 || 7)` deliberately skips
  "today" so it is always strictly in the future.
- `lastMon` — the most recent Monday at local 09:00, pulled back a week if it lands in the future.
- `ymd(mon0)` — locale-free but **local-timezone** `YYYY-MM-DD`.

**Post-processing (last two lines of `seed()`) — do not drop these:**
1. For **every** incident: denormalise `i.name` from its monitor, resolve `i.policy` via `polOfMon`, and
   **push a matching `Outage` onto the monitor** (`{from: started, to: resolved, cause, sev}`). This is
   what makes uptime/day-bars/charts show historic downtime.
2. Replay the notification ledger: `[...db.incidents].reverse()` (oldest first, non-mutating copy),
   keep only `lead` incidents, run `seedLedger` on each. Order matters because `seedLedger` → `fire` →
   `nid` consumes `db.seq` and `db.team.paid_sent`.

### Seeded copy strings (verbatim, user-visible)

- Team: `"Example Shop"`
- Users: `"Priya Nair"`, `"Leon Bauer"`, `"Amara Okafor"`, `"Finance"`
- Emails: `"priya@example.com"`, `"leon@example.com"`, `"amara@example.com"`, `"finance@example.com"`
- Contact labels: `"Mobile"`, `"Priya's phone"`, `"Leon's phone"`, `"Mobile"`, `"Work phone"`
- Phone numbers: `"+14155550142"`, `"+4915155501234"`, `"+14155550199"`
- Groups: `"Shop"`, `"Internal"`
- Integrations: `"#incidents"`, `"Discord on-call"` / `"discord.com"`, `"Ops webhook"` / `"hooks.example.com"`
- Schedule: `"Primary"`
- Policies: `"Checkout"`, `"Default"`
- Monitors: `"Shop home"`, `"Shop checkout"`, `"checkout-api"`, `"Database port"`, `"Gateway"`,
  `"Shop certificate"`, `"Apex DNS"`, `"example.com domain"`, `"Nightly backup"`, `"Home page speed"`,
  `"Staging site"`, `"New landing page"`
- Keyword to find: `"Add to cart"`
- Window note: `"Weekly deploy window"`
- Status page: title `"Example Shop"`, slug `"example-shop"`, host `"status.example.com"`,
  TXT token `"uptime-verify=9f2c41d07ab35e68"`, components `"Website"`, `"Checkout API"`
- Update 2 (`resolved`), title `"Errors at checkout"`, body:
  `"Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back."`
- Update 1 (`investigating`), title `"Errors at checkout"`, body:
  `"We are looking into errors at checkout. Some orders may fail."`
- API keys: `"CI pipeline"`, `"Grafana"`
- Audit actions: `"monitor.create"`, `"monitor.update"`, `"policy.put"`, `"window.create"`,
  `"status_page.update"`, `"member.invite"`, `"api_key.create"`; audit IP `"203.0.113.24"`

---

## 6. Selectors / derived helpers over `db` (lines 494–512) — verbatim

```js
const mon = (id) => db.monitors.find((m) => m.id === id);
const user = (id) => db.users.find((u) => u.id === id);
const me = () => user(db.me);
const defPol = () => db.policies.find((p) => p.default) || db.policies[0];
const policyOf = (inc) => db.policies.find((p) => p.id === inc.policy) || defPol();
const polOfMon = (m) => db.policies.find((p) => p.id === m.policy) || defPol();
const groupName = (id) => (db.groups.find((g) => g.id === id) || {}).name || "";
const plan = () => PLANS[db.team.plan];
const can = (r) => RANK[me().role] >= RANK[r];
const need = (r) => can(r) || (toast("This needs the " + r + " role.", "bad"), false);
const mstat = (m) => (m.paused ? "paused" : m.status);
const istate = (i) => (i.resolved ? "resolved" : i.acked ? "acknowledged" : "open");
const first = (name) => (name || "").split(" ")[0];
const initials = (name) => { const w = name.trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : name.slice(0, 2)).toUpperCase(); };
const imon = (i) => mon(i.monitor) || { id: "", name: i.name || "Deleted monitor", type: "http", target: "", regions: [], spec: {}, base: {}, outages: [], timeout: 10, gone: true };
const errWord = (c) => (c.code ? "HTTP " + c.code : c.error);
const actorName = (a) => (user(a) || db.keys.find((k) => k.id === a) || {}).name || a;
const audit = (action, object) => db.audit.unshift({ at: now(), actor: db.me, via: ui.via, action, object, ip: "203.0.113.24" });
const describe = (g) => (g.kind === "schedule" ? "whoever is on call for " + ((db.schedules.find((x) => x.id === g.id) || {}).name || "a deleted schedule") : g.kind === "user" ? (user(g.id) || {}).name || "a removed person" : (db.integrations.find((x) => x.id === g.id) || {}).name || "a deleted integration");
```

User-visible strings produced here (quote verbatim):
- `need(r)`: `"This needs the " + r + " role."` with toast kind `"bad"` — e.g. `"This needs the admin role."`
- `imon` fallback monitor name: `"Deleted monitor"`
- `errWord`: `"HTTP " + code` (e.g. `"HTTP 502"`), else the raw `error` cause code
- `describe`: `"whoever is on call for " + <schedule name>`, or `"a deleted schedule"`,
  `"a removed person"`, `"a deleted integration"`

Notes:
- `need()` is **impure** — it fires a toast as a side effect while returning a boolean. Do not call it
  during render.
- `audit()` mutates `db.audit` (unshift) and calls `now()` → **client only**.
- `actorName` resolves users **then** API keys, falling back to the raw id.
- `imon()` returns a *synthetic* monitor (with `gone: true`) so the incident UI never crashes on a
  deleted monitor. Note it has **no `created`, `status`, `interval`, `paused`, `group`, `tags`** — any
  code path that reads those must guard.
- `mstat()` is the only place `"paused"` appears as a status; `Monitor.paused` is a separate boolean.
- External dependency: `toast(message, kind)` where kind ∈ `"ok" | "warn" | "bad" | undefined`
  (defined outside this range).

---

## 7. The engine (lines 514–675)

### 7.1 On-call resolution — `dayNo`, `rota`, `shiftAt`

> Author's comment (line 516): *"Who is on call is computed, never stored: calendar days since the
> start, at a wall-clock handoff."*

```js
/* ===== 4. The small engine behind the demo: on-call, escalation, checks, uptime ===== */
const dayNo = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
// Who is on call is computed, never stored: calendar days since the start, at a wall-clock handoff.
function rota(sc, t) {
  if (!sc.members.length) return null;
  const d = new Date(t), s = new Date(sc.start + "T00:00:00"); let n = dayNo(d) - dayNo(s);
  if (d.getHours() * 60 + d.getMinutes() < sc.handoff) n--;
  if (n < 0) return null;
  const k = Math.floor(n / sc.days), edge = (j) => new Date(s.getFullYear(), s.getMonth(), s.getDate() + j * sc.days, Math.floor(sc.handoff / 60), sc.handoff % 60).getTime();
  return { user: sc.members[k % sc.members.length], from: edge(k), to: edge(k + 1) };
}
const shiftAt = (sc, t) => { const o = sc.overrides.filter((x) => t >= x.from && t < x.to).sort((a, b) => b.from - a.from)[0]; return o ? { user: o.user, from: o.from, to: o.to, override: true } : rota(sc, t); };
```

**Algorithm.**
1. `dayNo(d)` turns a local calendar date into an integer day index by re-encoding Y/M/D as **UTC**
   midnight and dividing by `DAY` (`864e5`), then `Math.round` to absorb DST drift.
2. `rota(sc, t)`:
   - `null` if the schedule has no members.
   - `s = new Date(sc.start + "T00:00:00")` — note the **no-`Z` suffix**, so it parses as **local
     midnight** (ES2015+ behaviour for date-time forms without an offset).
   - `n = dayNo(t) - dayNo(s)` = whole calendar days elapsed.
   - If the local wall-clock minute-of-day at `t` is **before** `sc.handoff`, decrement `n` — the new
     shift only starts at the handoff time, not at midnight.
   - `n < 0` ⇒ `null` (schedule has not started).
   - `k = floor(n / sc.days)` = rotation index; the person is `sc.members[k % members.length]`
     (round-robin, wrapping).
   - `edge(j)` = the j-th rotation boundary, built in **local time** from `s`'s Y/M/D plus
     `j * sc.days` days, at hour `floor(handoff/60)` and minute `handoff % 60`.
   - Returns `{ user, from: edge(k), to: edge(k + 1) }`.
3. `shiftAt(sc, t)`: overrides win. Pick every override whose half-open interval `[from, to)` contains
   `t`, sort **descending by `from`** (latest-created override wins ties/overlaps), take the first,
   return it with `override: true`. Otherwise fall back to `rota`.

**Browser hazards:** `new Date(...)`, `getHours/getMinutes`, local-time `Date` construction in `edge`.
`rota` is **timezone-dependent** — note it uses the **viewer's** timezone, *not* `sc.tz`. The stored
`sc.tz` is display metadata only in this implementation. **UNCLEAR / likely intentional simplification.**

### 7.2 Escalation route selection — `stepsFor`

> Author's comment (line 526): *"A warning walks only the warning route. With none, the first step's
> people are told, without paid channels."*

```js
// A warning walks only the warning route. With none, the first step's people are told, without paid channels.
const stepsFor = (p, sev) => { const w = sev === "warning", s = p.steps.filter((x) => (x.sev === "warning") === w); if (s.length || !w) return s; const f = p.steps.find((x) => x.sev !== "warning"); return f ? [{ wait: 0, sev: "warning", targets: f.targets.map((g) => ({ ...g, channels: (g.channels || []).filter((c) => !PAID.includes(c)) })) }] : []; };
```

**Algorithm.**
- `w = (sev === "warning")`.
- Filter the policy's steps so that `(step.sev === "warning") === w`. For a critical incident this yields
  every step **without** `sev: "warning"`; for a warning it yields only the warning-flagged steps.
- If that set is non-empty, or the severity is critical, return it as-is.
- Otherwise (warning severity, no warning route): synthesise **one** step from the first critical step —
  `{ wait: 0, sev: "warning", targets: <same targets with PAID channels stripped> }`.
  Targets with no `channels` get `channels: []` (an empty array, **not** undefined) — which then falls
  back to `["push", "email"]` inside `targetsFor`'s `person()`.
- If the policy has no critical step either, return `[]`.

### 7.3 Target resolution — `targetsFor`

```js
function targetsFor(p, sev, i, t) {
  const st = stepsFor(p, sev)[i], out = [], seen = {};
  if (!st) return out;
  const add = (o) => { const k = [o.user, o.integration, o.contact, o.channel].join(":"); if (!seen[k]) { seen[k] = 1; out.push(o); } };
  const person = (uid, chans) => {
    const u = user(uid); if (!u) return;
    (chans && chans.length ? chans : ["push", "email"]).forEach((ch) => {
      if (ch === "email") return add({ user: uid, channel: ch, hint: u.email[0] + "…" + u.email.slice(u.email.indexOf("@")) });
      const kind = ch === "push" || ch === "telegram" ? ch : "phone";
      const cs = db.contacts.filter((c) => c.user === uid && c.kind === kind && c.verified);   // an unverified contact is never used
      (kind === "push" ? cs : cs.slice(0, 1)).forEach((c) => add({ user: uid, contact: c.id, channel: ch, hint: kind === "phone" ? "…" + c.address.slice(-4) : c.label }));
    });
  };
  st.targets.forEach((g) => {
    if (g.kind === "integration") { const n = db.integrations.find((x) => x.id === g.id); if (n) add({ integration: n.id, channel: KIND_CH[n.kind], hint: n.name }); }
    else if (g.kind === "schedule") { const sc = db.schedules.find((x) => x.id === g.id), sh = sc && shiftAt(sc, t); if (sh) person(sh.user, g.channels); }
    else person(g.id, g.channels);
  });
  return out;
}
```

**Algorithm.**
- Dedupe key: `[user, integration, contact, channel].join(":")` — `undefined` members stringify to the
  empty slot, so e.g. `"u_17:::email"`. First writer wins; order of `out` is the order targets appear.
- `person(uid, chans)`:
  - Unknown user ⇒ nothing.
  - Channel list defaults to `["push", "email"]` when `chans` is falsy **or empty**.
  - `email` ⇒ no contact lookup; **masked hint** = `u.email[0] + "…" + u.email.slice(u.email.indexOf("@"))`,
    e.g. `priya@example.com` → `"p…@example.com"`. Uses the HORIZONTAL ELLIPSIS `…` (U+2026).
  - Otherwise, contact kind = `ch` itself for `push`/`telegram`, else `"phone"` (so `sms`, `whatsapp`
    and `call` all resolve against phone contacts).
  - **Only `verified: true` contacts are considered** ("an unverified contact is never used").
  - `push` fans out to **all** matching contacts; every other kind takes **only the first**
    (`cs.slice(0, 1)`).
  - Hint = `"…" + address.slice(-4)` for phone (e.g. `"…0142"`), or the contact's `label` for
    push/telegram (e.g. `"Priya's phone"`).
- `integration` ⇒ `{ integration: id, channel: KIND_CH[kind], hint: name }`. Missing integration ⇒ skipped.
- `schedule` ⇒ resolve `shiftAt(sc, t)` then treat the on-call user as a `person` with the group's
  channels. No schedule, or nobody on call, ⇒ skipped.
- `user` (the `else` branch, i.e. any kind that isn't `integration`/`schedule`) ⇒ `person(g.id, g.channels)`.

### 7.4 Sending — `fire` and `recover`

> Author's comments: *"One ledger row per group, step, address and channel, written before the send."*
> and *"The recovery list is built from what was really sent, and is never a phone call."*

```js
// One ledger row per group, step, address and channel, written before the send.
function fire(inc, i, t) {
  const warn = inc.severity === "warning";
  targetsFor(policyOf(inc), inc.severity, i, t).forEach((g) => {
    const paid = PAID.includes(g.channel), skip = paid ? (plan().paid === 0 ? "plan" : db.team.paid_sent >= plan().paid ? "quota" : "") : "";
    if (paid && !skip) db.team.paid_sent++;
    db.notifs.push({ id: nid("ntf"), grp: inc.group, kind: "down", step: warn ? 0 : i + 1, ...g, provider: skip ? "" : PROVIDER[g.channel], status: skip ? "skipped" : "sent", reason: skip, at: t, sent_at: skip ? 0 : t + 300 + Math.round(noise(db.seq) * 1500) });
  });
  inc.step = i; inc.stepAt = t;
}
// The recovery list is built from what was really sent, and is never a phone call.
function recover(inc, t) {
  const seen = {};
  db.notifs.filter((n) => n.grp === inc.group && n.kind === "down" && n.status === "sent" && n.channel !== "call").forEach((n) => {
    const k = [n.user, n.integration, n.contact, n.channel].join(":"); if (seen[k]) return; seen[k] = 1;
    db.notifs.push({ ...n, id: nid("ntf"), kind: "up", step: 0, at: t, sent_at: t + 400 });
  });
}
```

**`fire(inc, i, t)` — constants and rules.**
- Step label: warnings always record `step: 0`; critical incidents record `i + 1` (so the UI shows
  **1-based** steps while `inc.step` stays 0-based).
- Paid gating, evaluated **per target**, in order:
  - `plan().paid === 0` ⇒ `reason: "plan"`, `status: "skipped"`, `provider: ""`, `sent_at: 0`.
  - `db.team.paid_sent >= plan().paid` ⇒ `reason: "quota"`, same skip shape.
  - otherwise `db.team.paid_sent++` **before** the row is written.
- Delivery latency for a sent "down" row: `t + 300 + Math.round(noise(db.seq) * 1500)` ms —
  deterministic per `db.seq`, so between 300 ms and ~1800 ms. **Note `db.seq` was already incremented
  by `nid("ntf")` in the same object literal**, and property evaluation order means `id` is computed
  first — so `noise` sees the post-increment value.
- Writes the escalation cursor: `inc.step = i; inc.stepAt = t;`.

**`recover(inc, t)`.**
- Source set: ledger rows for the **same alert group**, `kind === "down"`, `status === "sent"`, and
  `channel !== "call"` (you never get a robocall telling you things are fine).
- Deduped by the same `[user, integration, contact, channel]` key.
- Each clone keeps every field of the original row (including `hint`, `provider`, `user`/`contact`/
  `integration`) but overrides `id` (new `nid("ntf")`), `kind: "up"`, `step: 0`, `at: t`,
  `sent_at: t + 400`.

### 7.5 Replaying the ledger at seed time — `seedLedger`

```js
function seedLedger(inc) {
  const steps = stepsFor(policyOf(inc), inc.severity); let t = inc.paged || inc.detected + 2000;
  for (let i = 0; i < steps.length; i++) {
    if ((inc.acked && inc.acked < t) || (inc.resolved && inc.resolved < t)) break;
    fire(inc, i, t); t += steps[i].wait * 1000;
    if (inc.severity === "warning") break;
  }
  if (inc.resolved) recover(inc, inc.resolved + 2000);
}
```

- First page time = `inc.paged` when present, else `inc.detected + 2000` (2 s).
- Walk steps in order; stop as soon as the incident was acknowledged or resolved **before** the
  current cursor `t`.
- Advance the cursor by `steps[i].wait * 1000` **after** firing.
- Warnings fire exactly **one** step then break.
- Recovery rows are written 2 s (`+ 2000`) after `inc.resolved`.

### 7.6 Opening an incident — `openIncident`

> Author's comment: *"Incidents of one team with the same key that open within 5 minutes share one
> alert group."*

```js
// Incidents of one team with the same key that open within 5 minutes share one alert group.
function openIncident(m, cause, sev, t) {
  const key = m.group || m.id, g = db.incidents.find((i) => !i.resolved && !i.acked && i.gkey === key && i.severity === sev && t - i.gopened < 5 * MIN), votes = {};
  if (sev !== "warning") m.regions.forEach((r) => (votes[r] = cause));
  let o = m.outages.find((x) => x.live && x.to === Infinity);
  if (!o) { o = { from: t - (sev === "warning" ? 2 * m.interval * 1000 : 0), to: Infinity, cause, sev, live: true }; m.outages.push(o); }
  const inc = { id: "inc_" + ++db.incN, monitor: m.id, name: m.name, cause, severity: sev, started: o.from, detected: t, votes, gkey: key, gopened: g ? g.gopened : t, group: g ? g.group : nid("grp"), lead: !g, policy: g ? g.policy : polOfMon(m).id };
  db.incidents.unshift(inc);
  m.status = sev === "warning" ? "degraded" : "down"; m.since = o.from;
  if (inc.lead) fire(inc, 0, t + 800);
}
```

**Algorithm and constants.**
- **Grouping key** `key = m.group || m.id` — monitors in the same group coalesce; ungrouped monitors
  group only with themselves.
- **Join window:** `t - i.gopened < 5 * MIN` (5 minutes = `3e5` ms), and the candidate must be
  unresolved, unacknowledged and the **same severity**.
- **Votes:** for critical severity, every region of the monitor votes the same `cause`; warnings get `{}`.
- **Outage reuse:** reuse any existing `live` outage still open (`to === Infinity`) — this is how
  `breakMonitors`'s "suspect" outage gets promoted. Otherwise create one. A **warning's outage is
  backdated by `2 * m.interval * 1000` ms** (two check intervals), matching the "slow on 3 checks in a
  row" story; a critical outage starts at `t`.
- **Id:** `"inc_" + ++db.incN` (**not** `nid`).
- Follower incidents inherit `group`, `gopened` and `policy` from the leader; the leader gets a fresh
  `nid("grp")` id and `policy = polOfMon(m).id`.
- Newest-first ordering: `db.incidents.unshift(inc)`.
- Monitor transitions to `"degraded"` (warning) or `"down"` (critical), `since = o.from`.
- **Only the leader pages**, at `t + 800` ms.

### 7.7 The demo's "break it" control — `breakMonitors`

```js
function breakMonitors(ids, cause, sev) {
  const t = now(), list = ids.map(mon).filter((m) => m && !m.paused && m.status === "up" && LIGHT.includes(m.type));
  closeDlg();
  if (!list.length) return toast("Nothing to break: those monitors are not up right now.");
  if (sev === "warning") { list.forEach((m) => openIncident(m, cause, sev, t)); toast(list[0].name + " is slow on 3 checks in a row. A warning opened.", "warn"); return render(); }
  list.forEach((m) => { m.status = "suspect"; m.since = t; m.outages.push({ from: t, to: Infinity, cause, sev, live: true }); });
  toast("One region saw a failure. Asking the other regions before anyone is told.", "warn"); render();
  setTimeout(() => {
    const still = list.filter((m) => m.status === "suspect"); if (!still.length) return;
    still.forEach((m, k) => openIncident(m, cause, sev, now() + k * 4));
    toast(still.length > 1 ? still.length + " monitors are down. They share one alert." : "Incident opened: " + still[0].name + " is down.", "bad"); render();
  }, reduce ? 0 : 2600);
}
```

**Eligibility:** monitor exists, not paused, `status === "up"`, and `LIGHT.includes(m.type)`.

**Toasts (verbatim copy, with kind):**
- no eligible monitors: `"Nothing to break: those monitors are not up right now."` (no kind → default)
- warning path: `list[0].name + " is slow on 3 checks in a row. A warning opened."`, kind `"warn"`
- critical, first phase: `"One region saw a failure. Asking the other regions before anyone is told."`, kind `"warn"`
- critical, after the confirm delay, >1 monitor: `still.length + " monitors are down. They share one alert."`, kind `"bad"`
- critical, after the confirm delay, 1 monitor: `"Incident opened: " + still[0].name + " is down."`, kind `"bad"`

**Timing:** the quorum/confirm theatre is `setTimeout(..., reduce ? 0 : 2600)` — **2600 ms**, collapsed to
**0 ms** when `prefers-reduced-motion: reduce`. Incidents are staggered by `now() + k * 4` ms so their
`detected` timestamps are distinct (and so grouping is stable).

**Browser-only:** `now()`, `setTimeout`, `reduce`, plus external `closeDlg()`, `toast()`, `render()`.

### 7.8 Acknowledge and resolve

```js
function acknowledge(inc, via) {   // POST /v1/incidents/{id}/acknowledge. One acknowledgement covers the group.
  const t = now();
  db.incidents.filter((i) => i.group === inc.group && !i.resolved && !i.acked).forEach((i) => { i.acked = t; i.ack_by = via === "slack" ? null : db.me; i.ack_via = via; });
}
function fixAll() {
  const t = now(), open = db.incidents.filter((i) => !i.resolved);
  db.monitors.forEach((m) => { m.outages.forEach((o) => { if (o.live && o.to === Infinity) o.to = t; }); if (["down", "degraded", "suspect"].includes(m.status)) { m.status = "up"; m.since = t; } });
  open.forEach((i) => (i.resolved = t)); open.filter((i) => i.lead).forEach((i) => recover(i, t + 1200));
  closeDlg(); toast(open.length ? "Fixed. " + open.length + (open.length === 1 ? " incident" : " incidents") + " resolved. Whoever was told gets a recovery notice." : "Nothing was broken.", "ok"); render();
}
```

- **API shape (author's comment):** `POST /v1/incidents/{id}/acknowledge`. *"One acknowledgement covers
  the group."* — every unresolved, unacknowledged incident sharing `inc.group` is acknowledged at once.
- `ack_by` is `null` when `via === "slack"` (Slack acks are not attributable to a known user);
  otherwise `db.me`.
- `fixAll()` closes every **live, still-open** outage at `t`, returns every `down`/`degraded`/`suspect`
  monitor to `"up"` with `since = t`, resolves all open incidents, and sends recovery notices for
  **leader** incidents only, `1200` ms later.
- Toasts (verbatim, kind `"ok"`):
  - `"Fixed. " + n + " incident" + " resolved. Whoever was told gets a recovery notice."` (singular)
  - `"Fixed. " + n + " incidents" + " resolved. Whoever was told gets a recovery notice."` (plural)
  - `"Nothing was broken."` when nothing was open.

### 7.9 The tick loop — `tick` and `live`

```js
function tick() {
  const t = now(); let changed = false;
  db.incidents.forEach((inc) => {
    if (!inc.lead || inc.resolved || inc.acked || inc.severity === "warning" || inc.step == null) return;
    const steps = stepsFor(policyOf(inc), inc.severity);
    if (inc.step < steps.length - 1 && t >= inc.stepAt + steps[inc.step].wait * 1000) { fire(inc, inc.step + 1, t); changed = true; toast("No answer on " + inc.id + ". Step " + (inc.step + 1) + " is running.", "warn"); }
  });
  const idle = !dlg.open && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || "");
  if (changed || (++ui.n % 30 === 0 && idle && route().page === "monitors")) render(); else live();
}
const live = () => { const t = now(); $$("[data-until]").forEach((e) => (e.textContent = dur(Math.max(0, +e.dataset.until - t)))); $$("[data-since]").forEach((e) => (e.textContent = dur(t - +e.dataset.since))); };
```

**Escalation advance conditions** (all must hold): incident is the group **leader**, not resolved, not
acknowledged, severity is **not** warning, and `inc.step != null`. Then if
`inc.step < steps.length - 1 && t >= inc.stepAt + steps[inc.step].wait * 1000`, fire the next step.

**Toast (verbatim):** `"No answer on " + inc.id + ". Step " + (inc.step + 1) + " is running."`, kind
`"warn"`. Note `inc.step` has **already been updated by `fire`** at this point, so the number shown is
the new step index + 1 — i.e. **step 2 of the escalation prints as "Step 2"**.

**Repaint policy:** full `render()` when something changed, or every **30th** tick (`++ui.n % 30 === 0`)
while **idle** and on the `monitors` page. Idle = the `<dialog>` `dlg` is closed **and** focus is not in
an `INPUT`/`SELECT`/`TEXTAREA`. Otherwise just `live()`.

**`live()` is a direct-DOM text patch** — it rewrites `textContent` of every `[data-until]` element with
`dur(max(0, until - now))` and every `[data-since]` element with `dur(now - since)`.
**In React this must become a client-side interval + state**, e.g. a `<RelativeDuration since=… />`
client component that re-renders on a 1 s timer; the `data-until` / `data-since` attributes are the
contract and should be preserved on the rendered elements if any non-React code still depends on them.

**UNCLEAR:** the tick interval itself (`setInterval(tick, ?)`) is set outside lines 359–675. The
`% 30` logic implies roughly one tick per second → a full monitors re-render every ~30 s.

**Browser-only:** `now()`, `document.activeElement`, `dlg.open`, `$$`, external `route()` and `render()`.

### 7.10 Synthetic checks — `checkAt`, `checksOf`

> Author's comment: *"Checks are worked out from the clock, so new ones appear as time passes. One
> region per slot, in turn."*

```js
// Checks are worked out from the clock, so new ones appear as time passes. One region per slot, in turn.
function checkAt(m, slot) {
  const n = Math.round(slot / (m.interval * 1000)), rs = m.regions.length ? m.regions : ["fra"], region = rs[n % rs.length];
  const o = m.outages.find((x) => slot >= x.from && slot < x.to), r = noise(hash(m.id) + n), base = m.base[region] || 180;
  let total = Math.round(base * (0.94 + r * 0.14)), ok = true, error = "", code = WEB.includes(m.type) ? 200 : 0;
  if (o && o.cause === "slow") total = Math.round(2150 + r * 300);
  else if (o) { ok = false; error = o.cause; code = /^http_/.test(o.cause) ? +o.cause.slice(5) : 0; total = o.cause === "timeout" ? m.timeout * 1000 : Math.round(base * (6 + r * 5)); }
  const dns = Math.round(total * 0.065), tcp = Math.round(total * 0.168), tls = /^(http|keyword|ssl)$/.test(m.type) && !/^http:/.test(m.target) ? Math.round(total * 0.261) : 0;
  return { at: slot, region, ok, error, code, total, dns, tcp, tls, ttfb: Math.max(0, total - dns - tcp - tls), kind: "scheduled" };
}
function checksOf(m, count) {
  if (m.type === "cron" || m.paused) return [];
  const iv = m.interval * 1000, off = (hash(m.id) % m.interval) * 1000, out = [], rs = m.regions;
  for (let slot = Math.floor((now() - off) / iv) * iv + off, k = 0; k < count && slot >= m.created; k++, slot -= iv) out.push(checkAt(m, slot));
  if (m.first) out.push(m.first);
  m.outages.filter((o) => o.live && o.sev !== "warning").forEach((o) => rs.forEach((r, k) => {   // the failed check and the confirmations the other regions took at once
    const c = checkAt(m, o.from); out.push({ ...c, at: o.from + (k ? 1400 + k * 500 : 0), region: r, kind: k ? "confirm" : "scheduled" });
  }));
  return out.sort((a, b) => b.at - a.at).slice(0, count);
}
```

**`checkAt(m, slot)` — the exact numbers.**
| Quantity | Formula |
|---|---|
| slot index `n` | `Math.round(slot / (m.interval * 1000))` |
| region | `rs[n % rs.length]`, `rs = m.regions.length ? m.regions : ["fra"]` — **round-robin, one region per slot** |
| outage at this slot | first `o` with `slot >= o.from && slot < o.to` (half-open) |
| deterministic jitter `r` | `noise(hash(m.id) + n)` ∈ `[0, 1)` |
| baseline | `m.base[region] || 180` |
| healthy total | `round(base * (0.94 + r * 0.14))` → ±7 % around baseline |
| slow total | `round(2150 + r * 300)` → 2150–2450 ms, `ok` stays **true** |
| timeout total | `m.timeout * 1000` |
| other failure total | `round(base * (6 + r * 5))` → 6×–11× baseline |
| `code` when healthy | `200` for `http`/`keyword`, else `0` |
| `code` when failing | `+cause.slice(5)` for `http_NNN` causes, else `0` |
| `dns` | `round(total * 0.065)` |
| `tcp` | `round(total * 0.168)` |
| `tls` | `round(total * 0.261)` only when `/^(http\|keyword\|ssl)$/.test(m.type)` **and** the target is **not** plain `http:` (`!/^http:/.test(m.target)`); else `0` |
| `ttfb` | `max(0, total - dns - tcp - tls)` |
| `kind` | `"scheduled"` |

> Note the "slow" branch keeps `ok: true` and the healthy `code` — a slow check is a **successful** check.

**`checksOf(m, count)`.**
1. Cron monitors and paused monitors return `[]`.
2. Per-monitor phase offset `off = (hash(m.id) % m.interval) * 1000` so monitors do not all check on the
   same second.
3. Walk backwards from the most recent aligned slot
   `Math.floor((now() - off) / iv) * iv + off`, step `-iv`, while `k < count` **and**
   `slot >= m.created`.
4. Append `m.first` if present (a pinned "first check" record).
5. For every **live, non-warning** outage, append one check per region at `o.from`:
   the first region (`k === 0`) is the `scheduled` failure at exactly `o.from`; every other region is a
   `confirm` at `o.from + 1400 + k * 500` ms. This is the visual "quorum confirmation" evidence.
6. Sort **descending by `at`** (newest first) and `slice(0, count)`.

**Browser-only:** `now()`. Everything else is deterministic given `m` and a fixed `now`.

### 7.11 Heartbeats — `beats`

```js
function beats(m, n) {   // the last n check-ins of a cron monitor, newest first
  const t = new Date(); t.setHours(2, 0, 41, 0); let last = t.getTime(); if (last > now()) last -= DAY;
  return Array.from({ length: n }, (_, k) => { const at = last - k * m.interval * 1000; return { at, none: at < m.created, ok: !m.outages.some((o) => at >= o.from - 1000 && at < o.to) }; });
}
```

- The anchor is **today at local 02:00:41**, pulled back a day if that is still in the future.
  (`02:00:41` matches the seeded `inc_5` start time `at(25, "02:00:41")`.)
- Beats step backwards by `m.interval * 1000` ms, newest first.
- `none: at < m.created` — before the monitor existed.
- `ok` is false when the beat falls in any outage window, widened by **1 second** on the leading edge
  (`at >= o.from - 1000 && at < o.to`).
- **Browser-only:** `new Date()`, `setHours` (local time), `now()`.

### 7.12 Uptime — `downMs`, `upPct`, `uptime`, `dayBars`

```js
const downMs = (m, from, to) => m.outages.reduce((s, o) => s + (o.sev === "warning" ? 0 : Math.max(0, Math.min(o.to, to) - Math.max(o.from, from))), 0);
const upPct = (ms, from, to) => { let span = 0, down = 0; ms.forEach((m) => { const f = Math.max(from, m.created); if (to > f && m.status !== "pending") { span += to - f; down += downMs(m, f, to); } }); return span ? 100 * (1 - down / span) : null; };
const uptime = (m, days) => upPct([m], now() - days * DAY, now());
function dayBars(ms) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  return Array.from({ length: 90 }, (_, i) => { const from = d0.getTime() - (89 - i) * DAY, u = upPct(ms, from, Math.min(from + DAY, now())); return `<i class="${u == null ? "" : u >= 99.95 ? "ok" : u >= 99 ? "part" : "bad"}" title="${new Date(from).toLocaleDateString([], { day: "numeric", month: "short" })}: ${u == null ? "no data" : pct(u)}"></i>`; }).join("");
}
```

- **`downMs`** sums the overlap of each outage with `[from, to)`. **Warnings contribute zero downtime.**
  Clamped with `max(0, …)` so non-overlapping outages add nothing. An open outage has `to === Infinity`,
  so `Math.min(o.to, to)` resolves to `to`.
- **`upPct(ms, from, to)`** aggregates across a list of monitors:
  - Each monitor's span starts at `max(from, m.created)` — a monitor is not penalised for time before it
    existed.
  - Monitors with `status === "pending"` are **excluded entirely**.
  - Returns `null` when the total span is 0 (render as `"—"` via `pct`).
  - Value is `100 * (1 - down / span)`.
- **`uptime(m, days)`** = `upPct([m], now() - days * DAY, now())`.
- **`dayBars(ms)`** renders a **90-day** strip (`Array.from({length: 90})`), oldest → newest, anchored to
  **local midnight today** (`d0`). Day `i` covers `[d0 - (89 - i) * DAY, min(from + DAY, now()))`.
  - CSS class thresholds: `u >= 99.95` → `"ok"`; `u >= 99` → `"part"`; otherwise `"bad"`;
    `u == null` → class `""` (empty).
  - `title` attribute: `` `${new Date(from).toLocaleDateString([], { day: "numeric", month: "short" })}: ${u == null ? "no data" : pct(u)}` `` — e.g. `"3 Dec: 99.98%"` or `"3 Dec: no data"`.
  - Element is `<i class="…" title="…"></i>`.
  - **Browser-only:** `new Date()` + `setHours(0,0,0,0)` + `toLocaleDateString` → local date and locale.
    In React, rebuild as 90 `<i>` elements in a client component; the `title` strings are the only copy.

### 7.13 Chart — `RANGES` and `chart`

```js
const RANGES = { "6h": 6 * HOUR, "24h": DAY, "7d": 7 * DAY, "30d": 30 * DAY };
function chart(m) {
  const span = RANGES[ui.range], end = now(), n = 60, step = span / n, W = 800, H = 180, reg = m.regions.includes(ui.creg) ? ui.creg : "all", rs = reg === "all" ? m.regions : [reg];
  const pts = Array.from({ length: n }, (_, i) => {
    const a = end - span + i * step, b = a + step, o = m.outages.find((x) => x.from < b && x.to > a), v = Math.max(...rs.map((r) => (m.base[r] || 180) * (0.95 + 0.16 * noise(
        hash(m.id + r) + Math.floor(a / step)) + 0.05 * Math.sin((a / DAY) * 6.283))));
    return { v: Math.round(o && o.cause === "slow" ? v * 11 : v), gap: b < m.created || (!!o && o.sev !== "warning" && Math.min(o.to, b) - Math.max(o.from, a) >= step / 2) };
  });
  const okp = pts.filter((p) => !p.gap); if (!okp.length || !rs.length) return `<p class="empty">No data in this range yet.</p>`;
  const max = Math.max(...okp.map((p) => p.v)) * 1.2, x = (i) => (((i + 0.5) / n) * W).toFixed(1), y = (v) => (H - (v / max) * H).toFixed(1);
  let line = "", area = "", run = [];
  const flush = () => { if (run.length > 1) { const d = run.map((i, k) => (k ? "L" : "M") + x(i) + " " + y(pts[i].v)).join(""); line += d; area += d + "L" + x(run[run.length - 1]) + " " + H + "L" + x(run[0]) + " " + H + "Z"; } run = []; };
  pts.forEach((p, i) => (p.gap ? flush() : run.push(i))); flush();
  const bands = m.outages.filter((o) => o.sev !== "warning" && o.to > end - span && o.from < end).map((o) => { const a = Math.max(0, (o.from - end + span) / span) * W, b = Math.min(1, (Math.min(o.to, end) - end + span) / span) * W; return `<rect class="band" x="${a.toFixed(1)}" y="0" width="${Math.max(3, b - a).toFixed(1)}" height="${H}"/>`; }).join("");
  return `<div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Response time over the chosen range. Red bands are outages."><path class="gl" d="M0 ${H / 4}H${W}M0 ${H / 2}H${W}M0 ${(H * 3) / 4}H${W}"/>${bands}<path class="ar" d="${area}"/><path class="ln" d="${line}"/></svg><span class="ymax">${Math.round(max).toLocaleString()} ms</span></div><div class="axis-row"><span>${ui.range} ago</span><span>${/* see below */""}</span><span>now</span></div>`;
}
```

> The axis-row middle span in the source is literally:
> `` `${reg === "all" ? "slowest region" : REGIONS[reg]}` `` embedded in
> `` `95th percentile, ${…}. Red is down.` ``. Full verbatim return value:
> ```js
> return `<div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Response time over the chosen range. Red bands are outages."><path class="gl" d="M0 ${H / 4}H${W}M0 ${H / 2}H${W}M0 ${(H * 3) / 4}H${W}"/>${bands}<path class="ar" d="${area}"/><path class="ln" d="${line}"/></svg><span class="ymax">${Math.round(max).toLocaleString()} ms</span></div><div class="axis-row"><span>${ui.range} ago</span><span>95th percentile, ${reg === "all" ? "slowest region" : REGIONS[reg]}. Red is down.</span><span>now</span></div>`;
> ```

**Constants:** `n = 60` buckets, `W = 800`, `H = 180` viewBox units, y-axis headroom `max * 1.2`,
gridlines at `H/4`, `H/2`, `3H/4`, minimum outage-band width `3` units, coordinates fixed to **1
decimal** (`toFixed(1)`).

**Region selection:** `reg = m.regions.includes(ui.creg) ? ui.creg : "all"` — an invalid/absent
`ui.creg` silently falls back to `"all"`. `rs = reg === "all" ? m.regions : [reg]`.

**Value per bucket:** `max` over the selected regions of
`(m.base[r] || 180) * (0.95 + 0.16 * noise(hash(m.id + r) + floor(a / step)) + 0.05 * sin((a / DAY) * 6.283))`
— deterministic noise plus a daily sine wave (`6.283` ≈ 2π). During a `slow` outage the value is
multiplied by **11**.

**Gap rule:** a bucket is a gap when it predates `m.created`, **or** a non-warning outage covers at least
**half** the bucket (`min(o.to, b) - max(o.from, a) >= step / 2`). Gaps break the path into runs; runs of
length 1 are dropped entirely (`if (run.length > 1)`).

**Empty state (verbatim):** `<p class="empty">No data in this range yet.</p>` — rendered when every point
is a gap **or** the monitor has no regions.

**Accessibility:** the `<svg>` carries `role="img"` and
`aria-label="Response time over the chosen range. Red bands are outages."`

**Classes used:** `.plot`, `.ymax`, `.axis-row`, `.empty`, and inside the SVG `.gl` (gridlines),
`.band` (outage rects), `.ar` (area fill), `.ln` (line).

**Browser/locale hazards:** `now()` and `Math.round(max).toLocaleString()` (thousands separator).

### 7.14 Maintenance windows — `winNow`, `covers`, `scopeText`

```js
function winNow(w) {   // the occurrence of a window that is running or comes next
  let a = w.from, b = w.to; const step = { daily: DAY, weekly: 7 * DAY, monthly: 30 * DAY }[w.repeat];
  if (step) while (b <= now()) { a += step; b += step; }
  return { ...w, from: a, to: b, state: b <= now() ? "ended" : a <= now() ? "active" : "upcoming" };
}
const covers = (w, m) => w.scope === "all" || (w.scope === "monitor" && w.sid === m.id) || (w.scope === "group" && w.sid === m.group) || (w.scope === "tag" && m.tags.includes(w.sid));
const scopeText = (w) => (w.scope === "all" ? "All monitors" : w.scope === "group" ? "Group: " + (groupName(w.sid) || "deleted") : w.scope === "tag" ? "#" + w.sid : (mon(w.sid) || {}).name || "A deleted monitor");
```

- Repeat steps: `daily` = `DAY`, `weekly` = `7 * DAY`, **`monthly` = `30 * DAY`** (a flat 30 days, not a
  calendar month — this is a deliberate simplification; keep it).
- Non-repeating windows (`repeat` falsy) are never advanced, so a past one-off reports `"ended"`.
- The `while` loop advances **both** edges until the window ends in the future.
- `state`: `"ended"` if `to <= now`, `"active"` if `from <= now`, else `"upcoming"`.
- `scopeText` copy (verbatim): `"All monitors"`, `"Group: " + name`, `"Group: deleted"`,
  `"#" + tag`, the monitor's name, or `"A deleted monitor"`.
- **Browser-only:** `now()` in `winNow` — the loop is unbounded-in-principle, so a window seeded far in
  the past with a repeat will iterate many times; bounded in practice by the seed data.

---

## 8. Implementation notes for the Next.js 16 / React 19 rebuild

1. **The entire demo data layer is wall-clock derived.** `seed()`, `checksOf`, `beats`, `dayBars`,
   `chart`, `winNow`, `uptime`, `ago`, `dt`, `hms`, `dayS`, `tick`, `live` all read `Date.now()` or build
   local `Date`s. None of this can run during SSR without a hydration mismatch. The recommended shape is
   a single **client** `ConsoleProvider` that calls `seed()` inside `useEffect` on mount (or
   `useSyncExternalStore` with a `getServerSnapshot` returning a skeleton) and holds `db` + `ui`.
2. **`reduce` must not be read at module scope.** Replace with a hook; its only consumer in this range is
   the 2600 ms delay in `breakMonitors`.
3. **`nid` / `++db.incN` / `db.team.paid_sent++` mutate shared state.** Keep them out of render; run them
   only in event handlers or a reducer. React 19 StrictMode will double-invoke effects — guard `seed()`
   so it runs once, or ids and `paid_sent` will drift.
4. **Preserve `data-until` / `data-since`** on any element whose text is a live duration; the original
   `live()` contract is `dur(max(0, until - now))` and `dur(now - since)`.
5. **`toLocaleString()` / `toLocaleDateString()` / `toLocaleTimeString()`** with `[]` as the locale means
   "whatever the machine says". If deterministic output is wanted, pin a locale (`"en-GB"` matches the
   `hourCycle: "h23"`, `day: "numeric", month: "short"` style of the design: `"3 Dec, 14:02"`).
6. **`esc()` becomes unnecessary** in JSX. Remove it rather than porting it, unless an HTML-string path
   (like `dayBars`/`chart`) is kept.
7. **External dependencies referenced but defined outside 359–675:** `toast(msg, kind)`, `render()`,
   `closeDlg()`, `dlg` (a `<dialog>` element), `route()` (returns `{ page, … }`). Their contracts are
   specified in the sibling markup/behaviour docs.
