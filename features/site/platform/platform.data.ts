import type { SiteIconName } from "@/components/kit";
import type { BrandKey } from "@/features/site/channels/channels.data";

/**
 * `#platform` — "For everyone the outage touches" (23 §1): seven bento cards, two of which
 * carry a one-way client interaction.
 *
 * Every string here is verbatim from A 2301–2416, curly quotes and all. The two state pairs
 * (`.sp-wait`/`.sp-live`, `.draft-go`/`.draft-done`, `.plan-go`/`.plan-done`) both ship in the
 * DOM; CSS picks, and `html:not(.js)` picks the *posted* side (11 §5.4), so the no-JS page is
 * still coherent.
 */

export const PLATFORM_COPY = {
  mark: "Platform",
  title: "For everyone the outage touches. Not only whoever is on call.",
  lede: "Customers get a status page, developers get an API, and the people who answer for the numbers get a report.",
} as const;

/**
 * Class strings the kit-ownership lint rule claims (§4.9) — `\bbar\b`, `\bkv\b`, `\bwho\b`,
 * `\bubars\b` and `\btline\b` are section geometry, not kit primitives — plus the five places
 * where the source hangs an `id`, a `role`/`tabindex` pair or an inline `style` on an element
 * whose class *is* a kit primitive. `Tile`, `Tag` and `Icon` accept none of those props, so
 * those five elements are drawn by hand from here. See deviations.md entry 104.
 */
export const CLS = {
  /** `article.bc.bc-top.b7.box#status-pages` — `Box` takes no `id`, and this one is linked to. */
  statusCard: "bc bc-top b7 box",
  /** `article.bc.b5.box#api` — same, the footer's "API" link lands here. */
  apiCard: "bc b5 box",
  /** `div.sp.tile#sp` — `.posted` lands on it, and `#sp` is the source's script handle. */
  statusTile: "sp tile",
  /** `div.tile.codet[role=region][tabindex=0]`. */
  codeTile: "tile codet",
  /** `ol.tline.tile[style="max-width:520px"]`. */
  auditTile: "tline tile",
  /** `span.tag.ok[style="margin-right:8px"]` inside `.sp-live`. */
  resolvedTag: "tag ok",
  /** `svg.ic[style="width:14px;height:14px"]` inside `.draft-done`. */
  smallIcon: "ic",
  /** `span.chip[aria-hidden="true"]` — the fake Subscribe button on the status page. */
  chip: "chip",
  bars: "ubars",
  /** `\bnote\b` matches inside `sp-note`, which is not the console's `.note` primitive. */
  spNote: "sp-note",
  kv: "kv",
  bar: "bar",
  who: "who",
} as const;

/** The ids 23 §0 lists as script handles. They stay, so the CSS and the anchors keep working. */
export const PLATFORM_IDS = {
  section: "platform",
  statusPages: "status-pages",
  api: "api",
  statusTile: "sp",
  draft: "sp-draft",
  post: "sp-post",
  plan: "plan",
  planOk: "plan-ok",
} as const;

/* ─── Card 1 — the status page ─────────────────────────────────────────────────────────── */

export interface UptimeRow {
  readonly service: string;
  readonly pct: string;
  /** `role="img"` needs a name; the bars themselves are 90 empty `<i>`. */
  readonly label: string;
  /** `data-part="77,89"` — which of the 90 days were only partly up. */
  readonly part: readonly number[];
}

/** 23 §1.2.1. Exactly 90 bars per row (11 §5.3). */
export const UPTIME_DAYS = 90;

export const UPTIME_ROWS: readonly UptimeRow[] = [
  {
    service: "Website",
    pct: "100%",
    label: "Website uptime, last 90 days",
    part: [],
  },
  {
    service: "Checkout API",
    pct: "99.98%",
    label: "Checkout API uptime, last 90 days",
    part: [77, 89],
  },
];

export const STATUS_PAGE = {
  name: "Example Shop status",
  subscribe: "Subscribe",
  banner: "All systems operational",
  /** `.sp-wait` — the state the page is in until somebody approves the draft. */
  wait: "No update posted yet. The draft is waiting for a person.",
  /** `.sp-live` — the tag, then the sentence, with no space between them. */
  resolved: "Resolved",
  live: "Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back.",
  title: "A status page that keeps itself up to date",
  icon: "page",
  body: "Incidents open and close on the page by themselves, on your own domain, above 90 days of uptime bars. The update is drafted by AI and posted after a person approves.",
} as const satisfies { readonly icon: SiteIconName } & Record<string, string>;

export const DRAFT = {
  by: "Drafted by AI",
  waiting: "not posted yet",
  /** Curly quotes, as authored. */
  quote:
    "“Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back.”",
  post: "Approve and post",
  edit: "Edit",
  done: "Posted by you. It is live on the page.",
  /** 31 §5.2 — written into the page-wide `#live` region on every press. */
  announce: "The update is posted on the status page.",
} as const;

/* ─── Card 2 — the API ─────────────────────────────────────────────────────────────────── */

export const API_CARD = {
  region: "Example API request",
  endpoint: "POST /v1/monitors",
  status: "201 Created",
  title: "Or skip the dashboard and script it",
  icon: "code",
  body: "Everything in the dashboard is in the API. Define monitors in a config file or in Terraform.",
  ticks: [
    "A new monitor is tested from a real probe before it is saved",
    "Bulk URL import",
  ],
} as const satisfies { readonly icon: SiteIconName; readonly ticks: readonly string[] } & Record<
  string,
  unknown
>;

/**
 * 23 §1.2.2 — the `<pre><code>` sample, byte for byte from A 2332–2341.
 *
 * The six-space base indent on every line after the first is the source file's own indentation,
 * preserved because `<pre>` preserves it: it is what the shipped page renders, and the reference
 * HTML outranks the spec's suggestion to de-indent (deviations.md entry 105). The two
 * apparently blank lines each hold those same six spaces. `$API_TOKEN` is literal text.
 *
 * Three pieces of it are highlighted: `.s` twice (the header, and the whole `-d` payload) and
 * `.c` once (both comment lines under one span).
 */
export const API_SAMPLE = {
  open: "curl https://api.example.net/v1/monitors \\\n        -H ",
  auth: '"Authorization: Bearer $API_TOKEN"',
  between: " \\\n        -d ",
  payload:
    "'{ \"url\": \"https://shop.example.com\",\n              \"interval_s\": 60,\n              \"regions\": [\"sgp\", \"fra\", \"iad\"] }'",
  /** The blank line holds six spaces, and the `.c` span opens *after* the next line's six. */
  gap: "\n      \n      ",
  comment:
    "# tested from Singapore before it was saved\n      # 200 in 184 ms: dns 12 + tcp 31 + tls 48 + ttfb 93",
  tail: '\n      \n      { "id": "m_42", "status": "up" }',
} as const;

/* ─── Card 3 — SLA and error budgets ───────────────────────────────────────────────────── */

export interface BudgetRow {
  readonly dt: string;
  readonly dd: string;
  /** `.bad` on the money, and only on the money. */
  readonly bad?: boolean;
}

export const SLA_CARD = {
  service: "checkout-api",
  month: "December",
  rows: [
    { dt: "SLA target", dd: "99.95%" },
    { dt: "Budget this month", dd: "22 min 19 s" },
    { dt: "Used by inc_7", dd: "6 min 31 s" },
    { dt: "Downtime cost", dd: "$1,303", bad: true },
  ] as readonly BudgetRow[],
  leftLabel: "Error budget left",
  left: "15 min 48 s",
  /** `style="--w:71%"` on the bar's fill. */
  spent: "71%",
  mailLabel: "Scheduled report, Monday 09:00",
  mail: "This week: 1 incident, 6 min 31 s down, $1,303 lost.",
  title: "SLA and error budgets",
  icon: "chart",
  body: "Each service gets a target, a budget and a running cost. A summary reaches your inbox every week or month.",
} as const satisfies { readonly icon: SiteIconName } & Record<string, unknown>;

/* ─── Card 4 — plain-English commands ──────────────────────────────────────────────────── */

export const PLAN = {
  ask: "Watch the checkout API every 30 seconds and call me if it fails two rounds in a row.",
  reply: "Here is the plan. Nothing changes until you confirm.",
  steps: [
    "API check on /v1/checkout, every 30 s",
    "Alert after 2 failing rounds",
    "Escalation: push first, then a phone call",
  ],
  confirm: "Confirm",
  edit: "Edit plan",
  /** `.plan-done` carries no `.acts`, unlike `.draft-done` (23 §1.4). */
  done: "Created. Tested from Singapore first: 200 in 184 ms.",
  /** 31 §5.3 — the announcement is *not* the same sentence as the visible one. */
  announce: "Monitor created. Tested from Singapore first: 200 in 184 ms.",
  title: "Plain-English commands",
  icon: "bubble",
  body: "Say what you want. Upcause drafts the plan and waits for you to confirm before anything changes.",
} as const satisfies { readonly icon: SiteIconName } & Record<string, unknown>;

/* ─── Card 5 — integrations ────────────────────────────────────────────────────────────── */

export interface CloudChip {
  readonly label: string;
  readonly icon: SiteIconName;
  /** `data-logo` in the source: the four marks a brand file would replace (32 §1). */
  readonly brand?: BrandKey;
}

/** 23 §1.5 — three rows; row 2 is the one the CSS offsets by a further 34px. */
export const CLOUD: readonly (readonly CloudChip[])[] = [
  [
    { label: "GitHub", icon: "branch" },
    { label: "CI pipelines", icon: "play" },
    { label: "Terraform", icon: "code" },
    { label: "Incident tools", icon: "bell" },
  ],
  [
    { label: "Slack", icon: "hash", brand: "slack" },
    { label: "Discord", icon: "headset", brand: "discord" },
    { label: "Webhooks", icon: "hook" },
    { label: "Telegram", icon: "send", brand: "telegram" },
    { label: "WhatsApp", icon: "bubble", brand: "whatsapp" },
  ],
  [
    { label: "Public API", icon: "code" },
    { label: "Config file", icon: "page" },
    { label: "Bulk URL import", icon: "list" },
    { label: "Auto-fix webhooks", icon: "hook" },
  ],
];

export const INTEGRATIONS_CARD = {
  title: "Integrations",
  icon: "plug",
  body: "GitHub, CI pipelines, incident tools and generic webhooks, next to the nine alert channels.",
} as const satisfies { readonly icon: SiteIconName } & Record<string, string>;

/* ─── Card 6 — teams and roles ─────────────────────────────────────────────────────────── */

export interface Member {
  readonly initials: string;
  readonly name: string;
  readonly role: string;
}

export const TEAM: readonly Member[] = [
  { initials: "PN", name: "Priya", role: "Owner" },
  { initials: "LB", name: "Leon", role: "Admin" },
  { initials: "AO", name: "Amara", role: "Member" },
  { initials: "FN", name: "Finance", role: "Viewer" },
];

export const ROLES_CARD = {
  title: "Teams and roles",
  icon: "users",
  body: "Owner, admin, member and viewer permissions, with groups and tags to keep services in order.",
} as const satisfies { readonly icon: SiteIconName } & Record<string, string>;

/* ─── Card 7 — SSO and audit log ───────────────────────────────────────────────────────── */

export interface AuditEntry {
  /** No `datetime`: these are times inside a story, and the third one is not even a time. */
  readonly time: string;
  readonly what: string;
  readonly lab: string;
}

export const AUDIT: readonly AuditEntry[] = [
  {
    time: "03:07:38",
    what: "You approved Roll back #482",
    lab: "A self-healing action on inc_7",
  },
  {
    time: "03:07:19",
    what: "You acknowledged inc_7",
    lab: "The escalation stopped at step 2",
  },
  {
    time: "Tue 16:12",
    what: "Priya edited the escalation policy",
    lab: "Wait before step 2 set to 5 minutes",
  },
];

export const SSO_CARD = {
  title: "SSO and audit log",
  icon: "key",
  body: "Sign in with SSO. Every change and every approval is logged with who did it and when.",
} as const satisfies { readonly icon: SiteIconName } & Record<string, string>;
