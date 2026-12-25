import { test, expect } from "bun:test";
import type { Schedule } from "@/lib/api/contracts/schedule";
import {
  dayNo,
  fromLocal,
  localMidnight,
  offsetAt,
  partsIn,
  rota,
  shiftAt,
} from "@/lib/api/mock/engine/oncall";

const UTC = "UTC";
/** Thursday 15 January 2026, 12:00 UTC. */
const T = Date.UTC(2026, 0, 15, 12, 0, 0);

const sc = (over: Partial<Schedule> = {}): Schedule => ({
  id: "sch_3",
  name: "Primary",
  tz: UTC,
  start: "2026-01-05", // a Monday
  handoff: 540, // 09:00
  days: 7,
  members: ["u_23", "u_31", "u_17"],
  overrides: [],
  ...over,
});

/* ── Calendar primitives ────────────────────────────────────────────────── */

test("partsIn reads the wall clock of the given zone, not the host's", () => {
  expect(partsIn(T, "UTC")).toEqual({
    year: 2026,
    month: 1,
    day: 15,
    hour: 12,
    minute: 0,
    second: 0,
    weekday: 4,
  });
  // Asia/Kolkata is UTC+05:30 all year.
  expect(partsIn(T, "Asia/Kolkata")).toEqual({
    year: 2026,
    month: 1,
    day: 15,
    hour: 17,
    minute: 30,
    second: 0,
    weekday: 4,
  });
});

test("offsetAt reports the zone offset in force", () => {
  expect(offsetAt(T, "UTC")).toBe(0);
  expect(offsetAt(T, "Asia/Kolkata")).toBe(5.5 * 3600_000);
  // New York is on standard time in January and on daylight time in July.
  expect(offsetAt(Date.UTC(2026, 0, 15, 12), "America/New_York")).toBe(-5 * 3600_000);
  expect(offsetAt(Date.UTC(2026, 6, 15, 12), "America/New_York")).toBe(-4 * 3600_000);
});

test("fromLocal round-trips a wall-clock reading and normalises overflow", () => {
  expect(fromLocal(UTC, 2026, 0, 15, 12)).toBe(T);
  expect(fromLocal("Asia/Kolkata", 2026, 0, 15, 17, 30)).toBe(T);
  // Day 0 of month 1 is the last day of January.
  expect(fromLocal(UTC, 2026, 1, 0)).toBe(Date.UTC(2026, 0, 31));
  expect(fromLocal(UTC, 2026, 0, 15 - 7)).toBe(Date.UTC(2026, 0, 8));
});

test("fromLocal survives a spring-forward gap by re-reading the offset", () => {
  // 02:30 on 8 March 2026 does not exist in New York; the second pass lands on 03:30 EDT.
  const t = fromLocal("America/New_York", 2026, 2, 8, 2, 30);
  expect(partsIn(t, "America/New_York").hour).toBe(3);
});

test("localMidnight is midnight of the zone's own calendar day", () => {
  expect(localMidnight(T, UTC)).toBe(Date.UTC(2026, 0, 15));
  // 12:00 UTC is already 17:30 on the 15th in Kolkata, whose midnight was 18:30 UTC on the 14th.
  expect(localMidnight(T, "Asia/Kolkata")).toBe(Date.UTC(2026, 0, 14, 18, 30));
});

test("dayNo is a whole-day index over the zone's calendar date", () => {
  expect(dayNo(T, UTC)).toBe(Math.round(Date.UTC(2026, 0, 15) / 864e5));
  expect(dayNo(T + 864e5, UTC) - dayNo(T, UTC)).toBe(1);
  // 23:00 UTC on the 15th is already the 16th in Kolkata.
  expect(dayNo(Date.UTC(2026, 0, 15, 23), "Asia/Kolkata")).toBe(dayNo(T, UTC) + 1);
});

/* ── rota ───────────────────────────────────────────────────────────────── */

test("rota is null before the first handoff and from the handoff on", () => {
  expect(rota(sc(), Date.UTC(2026, 0, 4, 23, 59), UTC)).toBeNull();
  expect(rota(sc(), Date.UTC(2026, 0, 5, 8, 59), UTC)).toBeNull();
  expect(rota(sc(), Date.UTC(2026, 0, 5, 9, 0), UTC)).toEqual({
    user: "u_23",
    from: Date.UTC(2026, 0, 5, 9, 0),
    to: Date.UTC(2026, 0, 12, 9, 0),
  });
});

test("rota holds the shift until the next handoff, not until midnight", () => {
  const first = {
    user: "u_23",
    from: Date.UTC(2026, 0, 5, 9, 0),
    to: Date.UTC(2026, 0, 12, 9, 0),
  };
  expect(rota(sc(), Date.UTC(2026, 0, 11, 23, 0), UTC)).toEqual(first);
  expect(rota(sc(), Date.UTC(2026, 0, 12, 8, 59), UTC)).toEqual(first);
  expect(rota(sc(), Date.UTC(2026, 0, 12, 9, 0), UTC)).toEqual({
    user: "u_31",
    from: Date.UTC(2026, 0, 12, 9, 0),
    to: Date.UTC(2026, 0, 19, 9, 0),
  });
});

test("rota round-robins and wraps past the end of the member list", () => {
  expect(rota(sc(), Date.UTC(2026, 0, 19, 9, 0), UTC)?.user).toBe("u_17");
  expect(rota(sc(), Date.UTC(2026, 0, 26, 9, 0), UTC)).toEqual({
    user: "u_23",
    from: Date.UTC(2026, 0, 26, 9, 0),
    to: Date.UTC(2026, 1, 2, 9, 0),
  });
});

test("rota is null for a schedule with nobody in it", () => {
  expect(rota(sc({ members: [] }), T, UTC)).toBeNull();
});

test("rota resolves in the viewer's zone, not in schedule.tz", () => {
  // 08:00 UTC on the 12th is 13:30 in Kolkata — past the 09:00 handoff there, not here.
  const t = Date.UTC(2026, 0, 12, 8, 0);
  expect(rota(sc(), t, UTC)?.user).toBe("u_23");
  expect(rota(sc(), t, "Asia/Kolkata")?.user).toBe("u_31");
});

test("the seeded schedule hands over weekly from its own start date", () => {
  const seeded = sc({ start: "2025-11-03" });
  expect(rota(seeded, T, UTC)).toEqual({
    user: "u_31",
    from: Date.UTC(2026, 0, 12, 9, 0),
    to: Date.UTC(2026, 0, 19, 9, 0),
  });
});

/* ── shiftAt ────────────────────────────────────────────────────────────── */

test("shiftAt falls through to the rotation when no override covers t", () => {
  expect(shiftAt(sc(), Date.UTC(2026, 0, 14, 0, 0), UTC)).toEqual({
    user: "u_31",
    from: Date.UTC(2026, 0, 12, 9, 0),
    to: Date.UTC(2026, 0, 19, 9, 0),
  });
});

test("an override wins, and the latest-starting one wins an overlap", () => {
  const s = sc({
    overrides: [
      { id: "o1", user: "u_40", from: Date.UTC(2026, 0, 13, 0), to: Date.UTC(2026, 0, 14, 0) },
      { id: "o2", user: "u_31", from: Date.UTC(2026, 0, 13, 6), to: Date.UTC(2026, 0, 13, 18) },
    ],
  });
  expect(shiftAt(s, Date.UTC(2026, 0, 13, 2), UTC)).toEqual({
    user: "u_40",
    from: Date.UTC(2026, 0, 13, 0),
    to: Date.UTC(2026, 0, 14, 0),
    override: true,
  });
  expect(shiftAt(s, Date.UTC(2026, 0, 13, 12), UTC)).toEqual({
    user: "u_31",
    from: Date.UTC(2026, 0, 13, 6),
    to: Date.UTC(2026, 0, 13, 18),
    override: true,
  });
});

test("an override's interval is half-open: [from, to)", () => {
  const s = sc({
    overrides: [
      { id: "o1", user: "u_40", from: Date.UTC(2026, 0, 13, 0), to: Date.UTC(2026, 0, 14, 0) },
    ],
  });
  expect(shiftAt(s, Date.UTC(2026, 0, 13, 0), UTC)?.override).toBe(true);
  expect(shiftAt(s, Date.UTC(2026, 0, 14, 0), UTC)?.override).toBeUndefined();
});
