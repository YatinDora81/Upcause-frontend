import { test, expect } from "bun:test";
import { frozenClock } from "@/lib/clock";
import { MIN } from "@/lib/format/time";
import type { Monitor } from "@/lib/api/contracts/monitor";
import { monOf, type Db } from "@/lib/api/mock/db";
import {
  acknowledge,
  confirmBreak,
  fixAll,
  openIncident,
  startBreak,
  tick,
} from "@/lib/api/mock/engine/incidents";
import { seed } from "@/lib/api/mock/seed";

const UTC = "UTC";
const T = Date.UTC(2026, 0, 15, 12, 0, 0);
const fresh = (): Db => seed(frozenClock(T, UTC));

const mon = (db: Db, id: string): Monitor => {
  const m = monOf(db, id);
  if (!m) throw new Error("missing monitor " + id);
  return m;
};

/* ── openIncident ───────────────────────────────────────────────────────── */

test("a critical incident opens with every region voting, and the leader pages at t + 800", () => {
  const db = fresh();
  const m = mon(db, "m_45");
  const inc = openIncident(db, m, "connect", "critical", T, UTC);
  expect(inc.id).toBe("inc_8");
  expect(db.incN).toBe(8);
  expect(inc.lead).toBe(true);
  expect(inc.gkey).toBe("g_2");
  expect(inc.group).toBe("grp_130");
  expect(inc.policy).toBe("pol_1");
  expect(inc.started).toBe(T);
  expect(inc.detected).toBe(T);
  expect(inc.votes).toEqual({ sgp: "connect", fra: "connect", iad: "connect" });
  expect(inc.step).toBe(0);
  expect(inc.stepAt).toBe(T + 800);
  expect(db.incidents[0]).toBe(inc);
  expect(m.status).toBe("down");
  expect(m.since).toBe(T);
  expect(m.outages.at(-1)).toEqual({
    from: T,
    to: Infinity,
    cause: "connect",
    sev: "critical",
    live: true,
  });
});

test("a second monitor in the same group inside 5 minutes joins the leader's alert", () => {
  const db = fresh();
  const lead = openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  const follower = openIncident(db, mon(db, "m_46"), "connect", "critical", T + 1000, UTC);
  expect(follower.id).toBe("inc_9");
  expect(follower.lead).toBe(false);
  expect(follower.group).toBe(lead.group);
  expect(follower.gopened).toBe(T);
  expect(follower.policy).toBe(lead.policy);
  // Only the leader pages.
  expect(follower.step).toBeUndefined();
});

test("past the 5-minute join window a new alert group opens", () => {
  const db = fresh();
  const lead = openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  const later = openIncident(db, mon(db, "m_46"), "connect", "critical", T + 5 * MIN, UTC);
  expect(later.lead).toBe(true);
  expect(later.group).not.toBe(lead.group);
});

test("a different severity never joins an existing group", () => {
  const db = fresh();
  const lead = openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  const warn = openIncident(db, mon(db, "m_46"), "slow", "warning", T + 1000, UTC);
  expect(warn.group).not.toBe(lead.group);
  expect(warn.lead).toBe(true);
});

test("a warning is backdated two check intervals, gets no votes, and degrades the monitor", () => {
  const db = fresh();
  const m = mon(db, "m_48"); // 300 s interval
  const inc = openIncident(db, m, "slow", "warning", T, UTC);
  expect(inc.started).toBe(T - 2 * 300 * 1000);
  expect(inc.votes).toEqual({});
  expect(m.status).toBe("degraded");
  expect(m.since).toBe(T - 600_000);
});

test("an open live outage is promoted rather than doubled", () => {
  const db = fresh();
  const m = mon(db, "m_45");
  const before = m.outages.length;
  m.outages.push({ from: T - 2000, to: Infinity, cause: "connect", sev: "critical", live: true });
  const inc = openIncident(db, m, "connect", "critical", T, UTC);
  expect(m.outages).toHaveLength(before + 1);
  expect(inc.started).toBe(T - 2000);
});

/* ── startBreak / confirmBreak ──────────────────────────────────────────── */

test("only unpaused, up, light-type monitors are eligible to break", () => {
  const db = fresh();
  const started = startBreak(
    db,
    ["m_45", "m_51", "m_58", "m_49", "m_nope"],
    "timeout",
    "critical",
    T,
    UTC,
  );
  // m_51 is paused, m_58 is cron, m_49 is a domain monitor, m_nope does not exist.
  expect(started.monitors.map((m) => m.id)).toEqual(["m_45"]);
  expect(started.phase).toBe("suspect");
});

test("nothing eligible means nothing happens", () => {
  const db = fresh();
  const started = startBreak(db, ["m_51"], "timeout", "critical", T, UTC);
  expect(started).toEqual({ monitors: [], phase: "none" });
  expect(db.incN).toBe(7);
});

test("the critical path goes suspect first and opens incidents only on confirmation", () => {
  const db = fresh();
  const started = startBreak(db, ["m_45", "m_46"], "timeout", "critical", T, UTC);
  expect(started.phase).toBe("suspect");
  expect(started.monitors.map((m) => m.status)).toEqual(["suspect", "suspect"]);
  expect(db.incN).toBe(7);

  const still = confirmBreak(db, started.monitors, "timeout", "critical", T + 2600, UTC);
  expect(still).toHaveLength(2);
  expect(db.incN).toBe(9);
  const [first, second] = db.incidents.filter((i) => i.started >= T);
  // Staggered by 4 ms so the `detected` timestamps stay distinct.
  expect(second?.detected).toBe(T + 2600);
  expect(first?.detected).toBe(T + 2604);
  // Same group key (g_2), inside the join window, so they share one alert.
  expect(first?.group).toBe(second?.group ?? "");
});

test("a monitor that recovered before the confirmation never opens an incident", () => {
  const db = fresh();
  const started = startBreak(db, ["m_45", "m_46"], "timeout", "critical", T, UTC);
  mon(db, "m_46").status = "up";
  const still = confirmBreak(db, started.monitors, "timeout", "critical", T + 2600, UTC);
  expect(still.map((m) => m.id)).toEqual(["m_45"]);
  expect(db.incN).toBe(8);
});

test("the warning path opens straight away, with no suspect phase", () => {
  const db = fresh();
  const started = startBreak(db, ["m_42"], "slow", "warning", T, UTC);
  expect(started.phase).toBe("warning");
  expect(mon(db, "m_42").status).toBe("degraded");
  expect(db.incN).toBe(8);
});

/* ── acknowledge ────────────────────────────────────────────────────────── */

test("one acknowledgement covers every open incident in the group", () => {
  const db = fresh();
  const lead = openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  openIncident(db, mon(db, "m_46"), "connect", "critical", T + 1000, UTC);
  const touched = acknowledge(db, lead, "console", T + 60_000);
  expect(touched.map((i) => i.id)).toEqual(["inc_9", "inc_8"]);
  expect(touched.every((i) => i.acked === T + 60_000)).toBe(true);
  expect(touched.every((i) => i.ack_by === "u_17" && i.ack_via === "console")).toBe(true);
});

test("a Slack acknowledgement is not attributable to a known human", () => {
  const db = fresh();
  const lead = openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  acknowledge(db, lead, "slack", T + 1000);
  expect(lead.ack_by).toBeNull();
  expect(lead.ack_via).toBe("slack");
});

test("acknowledging leaves already-resolved and already-acknowledged incidents alone", () => {
  const db = fresh();
  const lead = openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  acknowledge(db, lead, "console", T + 1000);
  const again = acknowledge(db, lead, "link", T + 2000);
  expect(again).toEqual([]);
  expect(lead.acked).toBe(T + 1000);
});

/* ── fixAll ─────────────────────────────────────────────────────────────── */

test("fixAll closes live outages, restores the monitors and sends recovery notices", () => {
  const db = fresh();
  openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  const seqBefore = db.seq;
  const resolved = fixAll(db, T + 10_000);
  expect(resolved.map((i) => i.id)).toEqual(["inc_8"]);
  expect(db.incidents.filter((i) => !i.resolved)).toHaveLength(0);
  expect(mon(db, "m_45").status).toBe("up");
  expect(mon(db, "m_45").since).toBe(T + 10_000);
  expect(mon(db, "m_45").outages.at(-1)?.to).toBe(T + 10_000);
  // One recovery row per sent, non-call target of the leader's ledger, 1200 ms later.
  const up = db.notifs.filter((n) => n.kind === "up" && n.at === T + 11_200);
  expect(up).toHaveLength(2);
  expect(db.seq).toBe(seqBefore + 2);
});

test("fixAll with nothing open changes nothing", () => {
  const db = fresh();
  const before = db.notifs.length;
  expect(fixAll(db, T)).toEqual([]);
  expect(db.notifs).toHaveLength(before);
});

test("fixAll leaves the seeded historical outages closed where they were", () => {
  const db = fresh();
  // m_52's seeded outage is open but NOT live, so fixAll must not touch it.
  const m52 = mon(db, "m_52");
  fixAll(db, T);
  expect(m52.outages[0]?.to).toBe(Infinity);
});

/* ── tick ───────────────────────────────────────────────────────────────── */

test("tick advances the leader's escalation once its step has timed out", () => {
  const db = fresh();
  const inc = openIncident(db, mon(db, "m_44"), "http_502", "critical", T, UTC);
  expect(inc.step).toBe(0);
  // pol_5's critical route is three steps, each waiting 300 s.
  expect(tick(db, T + 800 + 299_000, UTC)).toEqual([]);
  const moved = tick(db, T + 800 + 300_000, UTC);
  expect(moved).toHaveLength(1);
  expect(moved[0]?.step).toBe(1);
  expect(inc.step).toBe(1);
  expect(inc.stepAt).toBe(T + 800 + 300_000);
});

test("tick stops at the last step of the route", () => {
  const db = fresh();
  const inc = openIncident(db, mon(db, "m_44"), "http_502", "critical", T, UTC);
  let at = T + 800;
  for (let k = 0; k < 5; k++) {
    at += 300_000;
    tick(db, at, UTC);
  }
  expect(inc.step).toBe(2);
});

test("tick never advances a warning, an acknowledged incident or a follower", () => {
  const db = fresh();
  const warn = openIncident(db, mon(db, "m_42"), "slow", "warning", T, UTC);
  const lead = openIncident(db, mon(db, "m_44"), "http_502", "critical", T, UTC);
  const follower = openIncident(db, mon(db, "m_43"), "http_502", "critical", T + 100, UTC);
  acknowledge(db, lead, "console", T + 1000);
  expect(tick(db, T + 10 * 60_000, UTC)).toEqual([]);
  expect(warn.step).toBe(0);
  expect(follower.step).toBeUndefined();
});
