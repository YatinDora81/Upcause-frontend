/**
 * 53 §7–§8 — every string the Incidents slice renders, quoted exactly, including the curly
 * apostrophe, the ellipsis character and the em dash.
 *
 * The two tiny derivations below live here rather than in a component because both views need
 * them and neither is domain maths: `istate()` is defined behind the api seam
 * (`lib/api/mock/db.ts`, import-banned outside `lib/api/index.ts`) and the contract itself
 * documents the rule — "`resolved ? 'resolved' : acked ? 'acknowledged' : 'open'` — derived,
 * never stored". See deviations.md 2026-12-25 §41.
 */

import type {
  CauseCode,
  Incident,
  IncidentState,
  Integration,
  RegionId,
  Schedule,
  TargetGroup,
  TeamMember,
} from "@/lib/api/contracts";

export const incidentState = (i: Pick<Incident, "resolved" | "acked">): IncidentState =>
  i.resolved ? "resolved" : i.acked ? "acknowledged" : "open";

/** 53 §7.5 / §8.2 — the dot beside an incident is green, amber or red, never its state tone. */
export const incidentDotStatus = (i: Pick<Incident, "resolved" | "severity">): string =>
  i.resolved ? "up" : i.severity === "warning" ? "degraded" : "down";

/**
 * 53 §8.1 — `Object.keys(inc.votes)`, narrowed. Insertion order is render order in both the
 * "Checked from" card and the evidence region picker, so this never sorts.
 */
export const voteList = (
  votes: Incident["votes"],
): readonly (readonly [region: RegionId, vote: CauseCode | "ok"])[] =>
  Object.entries(votes).flatMap(([region, vote]) =>
    vote === undefined ? [] : [[region as RegionId, vote] as const],
  );

/**
 * 53 §7.4 / §4.3 — `div.bar-t`, the filter rail above a table. It has no kit component, and the
 * shared `primitiveClassNames` lint rule matches the bare substring `bar`, so the class name
 * cannot be written as a JSX literal. See deviations.md 2026-12-25 §42.
 */
export const FILTER_BAR = "bar-t";

export const STATE_FILTERS: readonly (readonly [value: "all" | IncidentState, label: string])[] = [
  ["all", "All"],
  ["open", "Open"],
  ["acknowledged", "Acknowledged"],
  ["resolved", "Resolved"],
];

export const LIST = {
  title: "Incidents",
  subOpen: (n: number): string => `${n} open right now.`,
  subQuiet: "Nothing is open. All quiet.",

  statWaiting: "Waiting for an answer",
  statWaitingNote: "open, nobody has acknowledged",
  statAcked: "Acknowledged",
  statAckedNote: "open, someone is on it",
  statMonth: "Last 30 days",
  statMonthNote: (critical: number): string => `${critical} critical`,
  statMedian: "Median time to acknowledge",
  statMedianNote: "last 30 days",
  /** The em dash the source prints when nothing was acknowledged in the window. */
  noMedian: "—",

  filterNote: "One outage is one incident. Related incidents share one alert.",

  colIncident: "Incident",
  colWhatFailed: "What failed",
  colSeverity: "Severity",
  colStarted: "Started",
  colLasted: "Lasted",
  colState: "State",

  grouped: (others: number): string => `, one alert with ${others} more`,

  emptyOpenTitle: "Nothing is open",
  emptyTitle: "No incidents here",
  emptyLast: (when: string): string => `The last incident started ${when}.`,
  emptyNever: "When a majority of healthy regions agree that something is down, it shows up here.",
} as const;

export const DETAIL = {
  monitorDeleted: "Monitor deleted",
  openTheMonitor: "Open the monitor",
  acknowledge: "Acknowledge",
  postUpdate: "Post a status update",
  ackToast: "Acknowledged. The escalation stopped.",

  checkedFrom: "Checked from",
  regionsNote: (failed: number, total: number, quorum: number): string =>
    `${failed} of ${total} regions failed. ${quorum} had to agree before anyone was told.`,
  noCheckinCause: "No check-in arrived within the period plus the grace.",
  slowCause: "Above the slow limit on 3 checks in a row, each from a different region.",

  probesSaw: "What the probes saw",
  timeline: "Timeline",

  facts: "Facts",
  factStarted: "Started",
  factDetected: "Detected",
  factAcknowledged: "Acknowledged",
  factResolved: "Resolved",
  factLasted: "Lasted",
  factOpenFor: "Open for",
  notYet: "Not yet",
  after: (d: string): string => `after ${d}`,

  escalation: (policy: string): string => `Escalation: ${policy}`,
  noRoute: (severity: string): string => `This policy tells nobody about ${severity} incidents.`,
  oneTap: "See the one-tap page that the link in a message opens",

  oneAlert: (monitors: number): string => `One alert, ${monitors} monitors`,
  oneAlertNote:
    "They opened within 5 minutes in the same group, so there is one escalation, and one acknowledgement covers them all.",

  whoWasTold: "Who was told",
  nobodyTold: "Nobody has been told yet.",
} as const;

export const TIMELINE = {
  firstSlow: "First slow check",
  checkinDue: "A check-in was due and did not arrive",
  firstFailed: "First failed check",
  firstFailedFrom: (region: string): string => ` from ${region}`,
  warningOpened: "Warning opened",
  incidentOpened: "Incident opened",
  regionsAgree: (failed: number, total: number): string => `${failed} of ${total} regions agree`,

  recoverySent: "Recovery notice sent",
  recoveryTail: ". Nobody is phoned to hear it is over.",
  notificationsSent: (route: string, sent: number): string =>
    `${route}: ${sent} notifications sent`,

  acknowledged: "Acknowledged",
  acknowledgedBy: (who: string): string => ` by ${who}`,
  ackTail: ". Nothing after this is sent.",

  closedQuietly: "Closed quietly",
  resolved: "Resolved",
  quietReason: "The monitor was paused or deleted",
  downFor: (d: string): string => `Down for ${d}`,
} as const;

export const LADDER = {
  warningRoute: "Warning route",
  step: (no: number): string => `Step ${no}`,
  atOnce: "at once",
  afterSilence: (wait: string): string => `after ${wait} of silence`,

  acknowledgedAt: (at: string): string => `Acknowledged at ${at}.`,
  waiting: "Waiting for an answer…",
  toldAt: (at: string): string => `Told at ${at}.`,
  toldAtNoAnswer: (at: string): string => `Told at ${at}. No answer.`,
  neverRan: "Never ran.",
  notReached: "Not reached yet.",
  runsInBefore: "Runs in ",
  runsInAfter: " unless someone acknowledges.",

  onCallFor: (schedule: string): string => `whoever is on call for ${schedule}`,
  deletedSchedule: "a deleted schedule",
  removedPerson: "a removed person",
  deletedIntegration: "a deleted integration",
} as const;

/** What `describe(g)` reads. The three lists come from the seam, never from a module global. */
export interface TargetDirectory {
  readonly schedules: readonly Schedule[];
  readonly members: readonly TeamMember[];
  readonly integrations: readonly Integration[];
}

/**
 * 53 §8.4 — `describe(g)`, the un-fired step's target line. `||` throughout, as the source has
 * it: a record that exists with an empty name still reads as the deleted wording.
 * See deviations.md 2026-12-25 §43 — On-call (54 §10.3) needs the same function.
 */
export const describeTarget = (g: TargetGroup, dir: TargetDirectory): string =>
  g.kind === "schedule"
    ? LADDER.onCallFor(dir.schedules.find((x) => x.id === g.id)?.name || LADDER.deletedSchedule)
    : g.kind === "user"
      ? dir.members.find((x) => x.id === g.id)?.name || LADDER.removedPerson
      : dir.integrations.find((x) => x.id === g.id)?.name || LADDER.deletedIntegration;

export const LEDGER = {
  colWhen: "When",
  colWho: "Who",
  colHow: "How",
  colAbout: "About",
  colStep: "Step",
  colOutcome: "Outcome",

  removedPerson: "Removed person",
  theRecovery: "The recovery",
  theOutage: "The outage",
  /** Literal lowercase: a warning route has no step number. */
  warningStep: "warning",
  accepted: "Accepted",
  inSeconds: (s: string): string => `in ${s} s`,
} as const;

export const EVIDENCE = {
  failedOnly: "Evidence is kept for failed checks only. ",
  silence: "This incident is about silence, so no request was made.",
  answeredSlowly: "No check failed here. The site answered, slowly.",

  caption:
    "Shown as text, never run. Secrets are replaced by a marker before a capture leaves the probe.",
  weSent: "What we sent",
  cameBack: "What came back",
  networkPath: "Network path",
  colHop: "Hop",
  colAddress: "Address",
  colTime: "Time",
  noAnswer: "no answer",
  noResponse: (error: string, words: string): string =>
    `No response. The probe reports ${error}: ${words}.`,

  request: (method: string, path: string, host: string): string =>
    `${method} ${path} HTTP/1.1\nHost: ${host}\nUser-Agent: uptime-probe/3\nAccept: */*`,
  sealedHeader: (name: string): string => `\n${name}: (hidden)`,
  hiddenBody: "\n\n(hidden)",
  /** Non-HTTP targets print the short type label, upper-cased, and the address. */
  bareRequest: (type: string, target: string): string => `${type} ${target}`,
  response: (code: number, why: string): string =>
    `HTTP/1.1 ${code} ${why}\nServer: nginx\nContent-Type: text/html\n\n<html>\n` +
    `<head><title>${code} ${why}</title></head>\n` +
    `<body><center><h1>${code} ${why}</h1></center><hr><center>nginx</center></body>\n</html>`,
} as const;
