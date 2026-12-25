import { test, expect } from "bun:test";
import { frozenClock } from "@/lib/clock";
import { DAY, HOUR } from "@/lib/format/time";
import type { Monitor } from "@/lib/api/contracts/monitor";
import { monOf, type Db } from "@/lib/api/mock/db";
import { dayBars, downMs, upPct, uptime } from "@/lib/api/mock/engine/uptime";
import { seed } from "@/lib/api/mock/seed";

const UTC = "UTC";
const T = Date.UTC(2026, 0, 15, 12, 0, 0);
const fresh = (): Db => seed(frozenClock(T, UTC));

const mk = (over: Partial<Monitor> = {}): Monitor => ({
  id: "m_x",
  name: "x",
  type: "http",
  target: "https://x.example.com/",
  interval: 60,
  timeout: 10,
  regions: ["sgp", "fra", "iad"],
  quorum: 2,
  confirm: 1,
  spec: {},
  tags: [],
  group: "",
  policy: "",
  status: "up",
  since: T,
  paused: false,
  managed: "console",
  key: "",
  base: {},
  outages: [],
  created: T - 120 * DAY,
  version: 1,
  ...over,
});

/* ── downMs ─────────────────────────────────────────────────────────────── */

test("downMs sums the overlap of every critical outage with the window", () => {
  const m = mk({
    outages: [{ from: T - 10 * DAY, to: T - 10 * DAY + HOUR, cause: "timeout", sev: "critical" }],
  });
  expect(downMs(m, T - 30 * DAY, T)).toBe(HOUR);
  expect(downMs(m, T - 7 * DAY, T)).toBe(0);
});

test("a warning contributes ZERO downtime", () => {
  const m = mk({
    outages: [{ from: T - 2 * DAY, to: T - 2 * DAY + 6 * HOUR, cause: "slow", sev: "warning" }],
  });
  expect(downMs(m, T - 30 * DAY, T)).toBe(0);
});

test("an open outage is clamped to the end of the window", () => {
  const m = mk({ outages: [{ from: T - HOUR, to: Infinity, cause: "timeout", sev: "critical" }] });
  expect(downMs(m, T - DAY, T)).toBe(HOUR);
  expect(Number.isFinite(downMs(m, T - DAY, T))).toBe(true);
});

test("an outage that only partly overlaps counts only the overlap", () => {
  const m = mk({
    outages: [{ from: T - 31 * DAY, to: T - 29 * DAY, cause: "timeout", sev: "critical" }],
  });
  expect(downMs(m, T - 30 * DAY, T)).toBe(DAY);
});

/* ── upPct ──────────────────────────────────────────────────────────────── */

test("upPct is one hour of downtime out of thirty days", () => {
  const m = mk({
    outages: [{ from: T - 10 * DAY, to: T - 10 * DAY + HOUR, cause: "timeout", sev: "critical" }],
  });
  expect(upPct([m], T - 30 * DAY, T)).toBeCloseTo(99.86111111111111, 10);
  expect(upPct([m], T - 7 * DAY, T)).toBe(100);
});

test("a pending monitor is excluded entirely, and an empty span is null", () => {
  expect(upPct([mk({ status: "pending" })], T - 30 * DAY, T)).toBeNull();
  expect(upPct([], T - 30 * DAY, T)).toBeNull();
  expect(upPct([mk()], T, T)).toBeNull();
});

test("a monitor is not penalised for time before it existed", () => {
  const young = mk({
    created: T - 10 * DAY,
    outages: [{ from: T - 20 * DAY, to: T - 19 * DAY, cause: "timeout", sev: "critical" }],
  });
  expect(upPct([young], T - 30 * DAY, T)).toBe(100);
});

test("upPct pools the spans of every monitor it is given", () => {
  const bad = mk({
    id: "a",
    outages: [{ from: T - 10 * DAY, to: T - 10 * DAY + HOUR, cause: "timeout", sev: "critical" }],
  });
  expect(upPct([bad, mk({ id: "b" })], T - 30 * DAY, T)).toBeCloseTo(99.93055555555556, 10);
});

/* ── uptime ─────────────────────────────────────────────────────────────── */

test("uptime is upPct over the last N days of the clock", () => {
  const m = mk({ outages: [{ from: T - HOUR, to: Infinity, cause: "timeout", sev: "critical" }] });
  expect(uptime(m, 1, T)).toBeCloseTo(95.83333333333334, 10);
  expect(uptime(m, 30, T)).toBeCloseTo(100 * (1 - HOUR / (30 * DAY)), 10);
});

test("the seeded Shop home monitor is perfect over 30 days and dips over 90", () => {
  const db = fresh();
  const m = monOf(db, "m_42");
  if (!m) throw new Error("missing m_42");
  expect(uptime(m, 30, T)).toBe(100);
  expect(uptime(m, 90, T)).toBeCloseTo(99.99537037037037, 10);
});

/* ── dayBars ────────────────────────────────────────────────────────────── */

test("dayBars is exactly 90 entries, oldest first, anchored to local midnight", () => {
  const bars = dayBars([mk()], T, UTC);
  expect(bars).toHaveLength(90);
  expect(bars[89]?.from).toBe(Date.UTC(2026, 0, 15));
  expect(bars[0]?.from).toBe(Date.UTC(2026, 0, 15) - 89 * DAY);
  expect(bars[0]?.from).toBe(Date.UTC(2025, 9, 18));
});

test("the last bar stops at now, not at the end of the day", () => {
  const m = mk({ outages: [{ from: T - HOUR, to: Infinity, cause: "timeout", sev: "critical" }] });
  const last = dayBars([m], T, UTC)[89];
  // Local midnight to T is 12 hours; one of them was down.
  expect(last?.uptime).toBeCloseTo(100 * (1 - HOUR / (12 * HOUR)), 10);
});

test("a day with no data is null, so the view can render the em dash", () => {
  const bars = dayBars([mk({ created: T - 10 * DAY })], T, UTC);
  expect(bars.filter((b) => b.uptime === null)).toHaveLength(79);
  expect(bars[78]?.uptime).toBeNull();
  expect(bars[79]?.uptime).toBe(100);
});

test("the day containing an outage reports the right percentage", () => {
  const m = mk({
    outages: [{ from: T - 10 * DAY, to: T - 10 * DAY + HOUR, cause: "timeout", sev: "critical" }],
  });
  const bars = dayBars([m], T, UTC);
  const hit = bars.findIndex((b) => b.uptime !== null && b.uptime < 100);
  expect(hit).toBe(79);
  expect(bars[79]?.uptime).toBeCloseTo(95.83333333333334, 10);
});

test("dayBars anchors to the given zone's midnight, not the host's", () => {
  const bars = dayBars([mk()], T, "Asia/Kolkata");
  expect(bars[89]?.from).toBe(Date.UTC(2026, 0, 14, 18, 30));
});
