/**
 * 55 §A — every string the Insights view prints, verbatim from temp/index-3.html lines
 * 1201–1228. One module, so nothing is retyped at a call site and the typographic punctuation
 * (the U+2014 em dash, the curly-free `95th percentile`) has exactly one home.
 */

/**
 * 55 §A.1 — the page lede. `app/(app)/(console)/insights/layout.tsx` owns the `<PageHead>` and
 * passes no `sub`, so nothing renders this yet; exported so the one-line layout fix has a
 * source. See the slice report.
 */
export const INSIGHTS_LEDE =
  "Every chart reads a rollup, so a screen costs the same at 100 monitors and at 100,000.";

/* ── Overview (55 §A.2) ──────────────────────────────────────────────────────── */

/** 55 §A.2.2 — `seg("days", …)`. `ui.days` is a number here; the kit compares stringified. */
export const DAY_OPTIONS: readonly (readonly [value: number, label: string])[] = [
  [7, "7 days"],
  [30, "30 days"],
  [90, "90 days"],
];

export const OVERVIEW = {
  compared: (days: number): string =>
    `Compared with the ${days} days before. Maintenance is left out of uptime.`,
  uptime: "Uptime",
  incidents: "Incidents",
  downtime: "Downtime",
  checks: "Checks run",
  before: (value: string | number): string => `before: ${value}`,
  across: (monitors: number): string => `across ${monitors} monitors`,
  healthTitle: "Health by group",
  colGroup: "Group",
  colMonitors: "Monitors",
  colUptime: "Uptime",
  colIncidents: "Incidents",
  colNow: "Now",
  healthEmpty: "No monitors yet. Add one and its numbers show up here.",
} as const;

/* ── Trends (55 §A.3) ────────────────────────────────────────────────────────── */

export const TRENDS = {
  chartTitle: "Incidents a week, last 12 weeks",
  /** The bars' native `title`; `day` is `dayS(w.from)`. */
  barTitle: (day: string, count: number): string => `Week of ${day}: ${count}`,
  tableTitle: "Detect, acknowledge, recover",
  colWeek: "Week of",
  colIncidents: "Incidents",
  colDetect: "To detect",
  colAcknowledge: "To acknowledge",
  colRecover: "To recover",
  empty: "No critical incident in the last 12 weeks.",
  footnote: "Times are medians: half the incidents were faster.",
} as const;

/* ── World map (55 §A.4) ─────────────────────────────────────────────────────── */

export const MAP = {
  mapTitle: "From where your sites are reached",
  /** 55 §A.4.3 — the `<b>` inside a `.mk-l` label when no monitor probes from the region. */
  idle: "idle",
  tableTitle: "Each region, last 10 minutes",
  colRegion: "Region",
  colMonitors: "Monitors checked",
  colPassing: "Checks passing",
  colP95: "95th percentile",
  colVote: "In the vote",
  /** Constant for every row, regardless of tone or monitor count (55 §A.4.4). */
  voteYes: "Yes",
  footnote:
    "A region that fails far more often than the others, across unrelated sites, sits out of the vote until its own results recover.",
} as const;

/* ── Reports (55 §A.5) ───────────────────────────────────────────────────────── */

export const REPORTS = {
  title: "Scheduled reports",
  colSends: "Sends",
  colTimezone: "Timezone",
  colTo: "To",
  colLastSent: "Last sent",
  weekly: "Every Monday",
  monthly: "On the 1st",
  /** The literal ` at ` that sits between the bold cadence and the time. */
  at: " at ",
  neverSent: "Not yet",
  preview: "Preview",
  delete: "Delete",
  newReport: "New report",
  emptyTitle: "No report scheduled",
  emptyText:
    "A weekly or monthly summary by email, for the people who answer for the numbers.",

  dialogTitle: "New scheduled report",
  submit: "Schedule report",
  fieldCadence: "How often",
  fieldAt: "Send at",
  fieldTo: "Recipients",
  cadenceWeekly: "Weekly, on Monday",
  cadenceMonthly: "Monthly, on the 1st",
  recipientsHint: "Up to 20 addresses, separated by commas.",
  recipientsError: "1 to 20 email addresses.",
  scheduled: "Report scheduled.",
  deleted: "Report deleted.",

  /** `"Your " + r.cadence + " uptime report"` — the cadence is lower-case, not capitalised. */
  previewTitle: (cadence: string): string => `Your ${cadence} uptime report`,
  previewLede: (days: number): string => `The last ${days} days: `,
  previewUptime: " uptime, ",
  /** Singular at exactly one, plural otherwise. The count itself is bold; this word is not. */
  previewIncidents: (n: number): string => ` ${n === 1 ? "incident" : "incidents"}, `,
  previewDowntime: " of downtime.",
  colIncident: "Incident",
  colStarted: "Started",
  colLasted: "Lasted",
  /** An unresolved incident's `Lasted` cell. */
  open: "open",
  previewEmpty: "No incident in this period.",
  previewFootnote:
    "This is the mail the recipients get. Maintenance windows are left out of uptime.",
} as const;
