/**
 * 51 §7.6–7.9 — opening an incident, the demo's "break it" control, acknowledge, fix-all, and
 * the escalation tick.
 *
 * The two toast-and-timer halves of the source's `breakMonitors` are split into `startBreak`
 * (synchronous) and `confirmBreak` (the quorum theatre, 2600 ms later). The delay and the copy
 * belong to the caller; the state changes belong here. See `deviations.md`.
 */

import type { Ms } from "@/lib/clock";
import { LIGHT } from "@/lib/constants/domain";
import { MIN } from "@/lib/format/time";
import { monOf, polOfMon, policyOf, type Db } from "../db";
import type { Incident } from "../../contracts/incident";
import type { Monitor, Outage } from "../../contracts/monitor";
import type { CauseCode, RegionId, Severity, ViaCode } from "../../contracts/scalars";
import { fire, recover, stepsFor } from "./escalation";
import { nextIncidentId, nid } from "./ids";

/** The quorum/confirm theatre, in ms. Collapsed to 0 under `prefers-reduced-motion` by the UI. */
export const CONFIRM_DELAY_MS = 2600;

/** Incidents of one team with the same key that open within 5 minutes share one alert group. */
export function openIncident(
  db: Db,
  m: Monitor,
  cause: CauseCode,
  sev: Severity,
  t: Ms,
  tz: string,
): Incident {
  const key = m.group || m.id;
  const g = db.incidents.find(
    (i) =>
      !i.resolved &&
      !i.acked &&
      i.gkey === key &&
      i.severity === sev &&
      i.gopened !== undefined &&
      t - i.gopened < 5 * MIN,
  );
  const votes: Partial<Record<RegionId, CauseCode | "ok">> = {};
  if (sev !== "warning") m.regions.forEach((r) => (votes[r] = cause));
  // Reuse the still-open live outage `breakMonitors` wrote, so "suspect" is promoted, not doubled.
  let o = m.outages.find((x) => x.live && x.to === Infinity);
  if (!o) {
    // A warning is backdated two check intervals — the "slow on 3 checks in a row" story.
    o = {
      from: t - (sev === "warning" ? 2 * m.interval * 1000 : 0),
      to: Infinity,
      cause,
      sev,
      live: true,
    } satisfies Outage;
    m.outages.push(o);
  }
  const inc: Incident = {
    id: nextIncidentId(db),
    monitor: m.id,
    name: m.name,
    cause,
    severity: sev,
    started: o.from,
    detected: t,
    votes,
    gkey: key,
    gopened: g ? g.gopened : t,
    group: g ? g.group : nid(db, "grp"),
    lead: !g,
    policy: g ? g.policy : (polOfMon(db, m)?.id ?? ""),
  };
  db.incidents.unshift(inc);
  m.status = sev === "warning" ? "degraded" : "down";
  m.since = o.from;
  // Only the leader pages.
  if (inc.lead) fire(db, inc, 0, t + 800, tz);
  return inc;
}

export interface BreakStart {
  /** The eligible monitors, in the order the ids were given. Empty means nothing was broken. */
  readonly monitors: Monitor[];
  /** `"warning"` opened incidents at once; `"suspect"` needs `confirmBreak` after the delay. */
  readonly phase: "none" | "warning" | "suspect";
}

/** Eligible: the monitor exists, is not paused, is `up`, and its type is in `LIGHT`. */
export function startBreak(
  db: Db,
  ids: readonly string[],
  cause: CauseCode,
  sev: Severity,
  t: Ms,
  tz: string,
): BreakStart {
  const monitors = ids
    .map((id) => monOf(db, id))
    .filter((m): m is Monitor => !!m && !m.paused && m.status === "up" && LIGHT.includes(m.type));
  if (!monitors.length) return { monitors, phase: "none" };
  if (sev === "warning") {
    monitors.forEach((m) => openIncident(db, m, cause, sev, t, tz));
    return { monitors, phase: "warning" };
  }
  monitors.forEach((m) => {
    m.status = "suspect";
    m.since = t;
    m.outages.push({ from: t, to: Infinity, cause, sev, live: true });
  });
  return { monitors, phase: "suspect" };
}

/**
 * The other regions answer. Only monitors still `suspect` open an incident, staggered by 4 ms so
 * their `detected` timestamps stay distinct and the grouping is stable.
 */
export function confirmBreak(
  db: Db,
  monitors: readonly Monitor[],
  cause: CauseCode,
  sev: Severity,
  t: Ms,
  tz: string,
): Monitor[] {
  const still = monitors.filter((m) => m.status === "suspect");
  still.forEach((m, k) => openIncident(db, m, cause, sev, t + k * 4, tz));
  return still;
}

/** One acknowledgement covers the whole alert group. */
export function acknowledge(db: Db, inc: Incident, via: ViaCode, t: Ms): Incident[] {
  const touched = db.incidents.filter((i) => i.group === inc.group && !i.resolved && !i.acked);
  touched.forEach((i) => {
    i.acked = t;
    // A Slack ack is not attributable to a known human.
    i.ack_by = via === "slack" ? null : db.me;
    i.ack_via = via;
  });
  return touched;
}

const RECOVERABLE = ["down", "degraded", "suspect"];

/** Closes every live outage, returns the monitors to `up`, resolves everything open. */
export function fixAll(db: Db, t: Ms): Incident[] {
  const open = db.incidents.filter((i) => !i.resolved);
  db.monitors.forEach((m) => {
    m.outages.forEach((o) => {
      if (o.live && o.to === Infinity) o.to = t;
    });
    if (RECOVERABLE.includes(m.status)) {
      m.status = "up";
      m.since = t;
    }
  });
  open.forEach((i) => (i.resolved = t));
  open.filter((i) => i.lead).forEach((i) => recover(db, i, t + 1200));
  return open;
}

export interface StepAdvance {
  readonly incident: Incident;
  /** The 0-based cursor `fire` just wrote. The UI prints `step + 1`. */
  readonly step: number;
}

/**
 * Advances the escalation of every group leader whose current step has timed out. Returns what
 * moved, so the caller can raise one toast per advance (51 §7.9).
 */
export function tick(db: Db, t: Ms, tz: string): StepAdvance[] {
  const moved: StepAdvance[] = [];
  db.incidents.forEach((inc) => {
    if (
      !inc.lead ||
      inc.resolved ||
      inc.acked ||
      inc.severity === "warning" ||
      inc.step == null ||
      inc.stepAt == null
    ) {
      return;
    }
    const policy = policyOf(db, inc);
    if (!policy) return;
    const steps = stepsFor(policy, inc.severity);
    const cur = steps[inc.step];
    if (cur && inc.step < steps.length - 1 && t >= inc.stepAt + cur.wait * 1000) {
      fire(db, inc, inc.step + 1, t, tz);
      moved.push({ incident: inc, step: inc.step });
    }
  });
  return moved;
}
