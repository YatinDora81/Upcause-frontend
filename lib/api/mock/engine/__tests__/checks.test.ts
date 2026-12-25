import { test, expect } from "bun:test";
import { frozenClock } from "@/lib/clock";
import { DAY } from "@/lib/format/time";
import type { Monitor } from "@/lib/api/contracts/monitor";
import { monOf, type Db } from "@/lib/api/mock/db";
import { beats, checkAt, checksOf } from "@/lib/api/mock/engine/checks";
import { openIncident } from "@/lib/api/mock/engine/incidents";
import { hash } from "@/lib/api/mock/engine/rng";
import { seed } from "@/lib/api/mock/seed";

const UTC = "UTC";
const T = Date.UTC(2026, 0, 15, 12, 0, 0);
const fresh = (): Db => seed(frozenClock(T, UTC));

const mon = (db: Db, id: string): Monitor => {
  const m = monOf(db, id);
  if (!m) throw new Error("missing monitor " + id);
  return m;
};

/** The newest aligned slot of `m_42`: hash("m_42") % 60 === 59, so it checks at :59. */
const SLOT_42 = T - 1000;

/* ── checkAt ────────────────────────────────────────────────────────────── */

test("a healthy web check is ±7 % of the region baseline with the phase split out", () => {
  const db = fresh();
  expect(checkAt(mon(db, "m_42"), SLOT_42)).toEqual({
    at: SLOT_42,
    region: "sgp",
    ok: true,
    error: "",
    code: 200,
    total: 181,
    dns: 12,
    tcp: 30,
    tls: 47,
    ttfb: 92,
    kind: "scheduled",
  });
});

test("one region per slot, in turn", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  expect([0, 1, 2, 3].map((k) => checkAt(m, SLOT_42 - k * 60_000).region)).toEqual([
    "sgp",
    "iad",
    "fra",
    "sgp",
  ]);
});

test("a region-less monitor falls back to Frankfurt and the 180 ms default baseline", () => {
  const m: Monitor = { ...mon(fresh(), "m_42"), id: "m_x", regions: [], base: {} };
  const c = checkAt(m, SLOT_42);
  expect(c.region).toBe("fra");
  // noise(hash("m_x") + n) drives the jitter; the baseline it scales is 180.
  expect(c.total).toBeGreaterThanOrEqual(Math.round(180 * 0.94));
  expect(c.total).toBeLessThanOrEqual(Math.round(180 * 1.08));
});

test("a timeout spends the whole timeout and reports no status code", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - 600_000, to: Infinity, cause: "timeout", sev: "critical" });
  expect(checkAt(m, SLOT_42)).toEqual({
    at: SLOT_42,
    region: "sgp",
    ok: false,
    error: "timeout",
    code: 0,
    total: 10_000,
    dns: 650,
    tcp: 1680,
    tls: 2610,
    ttfb: 5060,
    kind: "scheduled",
  });
});

test("an http_NNN cause parses its status and runs 6 to 11 times the baseline", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - 600_000, to: Infinity, cause: "http_502", sev: "critical" });
  const c = checkAt(m, SLOT_42);
  expect(c.ok).toBe(false);
  expect(c.code).toBe(502);
  expect(c.error).toBe("http_502");
  expect(c.total).toBe(1407);
});

test("a slow check is still a SUCCESSFUL check", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - 600_000, to: Infinity, cause: "slow", sev: "warning" });
  const c = checkAt(m, SLOT_42);
  expect(c.ok).toBe(true);
  expect(c.error).toBe("");
  expect(c.code).toBe(200);
  expect(c.total).toBe(2249);
});

test("only http, keyword and ssl negotiate TLS, and never over plain http:", () => {
  const db = fresh();
  const tcp = checkAt(mon(db, "m_45"), T - 6000);
  expect(tcp).toEqual({
    at: T - 6000,
    region: "sgp",
    ok: true,
    error: "",
    code: 0,
    total: 33,
    dns: 2,
    tcp: 6,
    tls: 0,
    ttfb: 25,
    kind: "scheduled",
  });
  const plain: Monitor = { ...mon(db, "m_42"), target: "http://shop.example.com/" };
  expect(checkAt(plain, SLOT_42).tls).toBe(0);
  expect(checkAt(plain, SLOT_42).ttfb).toBe(181 - 12 - 30);
});

test("the outage window is half-open: [from, to)", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: SLOT_42, to: SLOT_42 + 60_000, cause: "timeout", sev: "critical" });
  expect(checkAt(m, SLOT_42).ok).toBe(false);
  expect(checkAt(m, SLOT_42 + 60_000).ok).toBe(true);
});

/* ── checksOf ───────────────────────────────────────────────────────────── */

test("checksOf walks back from the monitor's own phase offset, newest first", () => {
  const db = fresh();
  expect(hash("m_42") % 60).toBe(59);
  const cs = checksOf(mon(db, "m_42"), 5, T);
  expect(cs.map((c) => c.at - T)).toEqual([-1000, -61_000, -121_000, -181_000, -241_000]);
  expect(cs.map((c) => c.region)).toEqual(["sgp", "iad", "fra", "sgp", "iad"]);
  expect(cs.map((c) => c.total)).toEqual([181, 195, 175, 173, 202]);
});

test("cron and paused monitors have no checks at all", () => {
  const db = fresh();
  expect(checksOf(mon(db, "m_58"), 5, T)).toEqual([]);
  expect(checksOf(mon(db, "m_51"), 5, T)).toEqual([]);
});

test("checksOf never reaches back past the monitor's creation", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.created = T - 150_000;
  expect(checksOf(m, 20, T).map((c) => c.at - T)).toEqual([-1000, -61_000, -121_000]);
});

test("a live outage adds the failed check plus one confirmation per other region", () => {
  const db = fresh();
  openIncident(db, mon(db, "m_45"), "connect", "critical", T, UTC);
  const cs = checksOf(mon(db, "m_45"), 8, T);
  expect(cs.slice(0, 3).map((c) => [c.at - T, c.region, c.kind, c.error])).toEqual([
    [2400, "iad", "confirm", "connect"],
    [1900, "fra", "confirm", "connect"],
    [0, "sgp", "scheduled", "connect"],
  ]);
  expect(cs.slice(3).every((c) => c.ok)).toBe(true);
});

test("the pinned first check is appended and sorts into place", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.created = T - 150_000;
  m.first = {
    at: T - 149_000,
    region: "fra",
    ok: true,
    error: "",
    code: 200,
    total: 184,
    dns: 12,
    tcp: 31,
    tls: 48,
    ttfb: 93,
    kind: "test",
  };
  const cs = checksOf(m, 10, T);
  expect(cs.at(-1)?.kind).toBe("test");
  expect(cs.map((c) => c.at - T)).toEqual([-1000, -61_000, -121_000, -149_000]);
});

/* ── beats ──────────────────────────────────────────────────────────────── */

test("beats anchor to today at local 02:00:41 and step back by the interval", () => {
  const db = fresh();
  const b = beats(mon(db, "m_58"), 4, T, UTC);
  const anchor = Date.UTC(2026, 0, 15, 2, 0, 41);
  expect(b.map((x) => x.at)).toEqual([anchor, anchor - DAY, anchor - 2 * DAY, anchor - 3 * DAY]);
  expect(b.every((x) => !x.none && x.ok)).toBe(true);
});

test("an anchor still in the future is pulled back a day", () => {
  const db = fresh();
  const early = Date.UTC(2026, 0, 15, 1, 0, 0);
  expect(beats(mon(db, "m_58"), 1, early, UTC)[0]?.at).toBe(Date.UTC(2026, 0, 14, 2, 0, 41));
});

test("a beat inside an outage is not ok, with the leading edge widened by one second", () => {
  const db = fresh();
  const m = mon(db, "m_58");
  // inc_5's seeded outage starts exactly 25 days back at 02:00:41 and runs to 03:10:02.
  const b = beats(m, 30, T, UTC);
  expect(b[25]?.ok).toBe(false);
  expect(b[24]?.ok).toBe(true);
  expect(b[26]?.ok).toBe(true);
});

test("a beat before the monitor existed is an empty slot", () => {
  const db = fresh();
  const m = mon(db, "m_58");
  m.created = T - 3 * DAY;
  expect(beats(m, 5, T, UTC).map((x) => x.none)).toEqual([false, false, false, true, true]);
});

test("beats resolve the anchor in the given zone, not the host's", () => {
  const db = fresh();
  const m = mon(db, "m_58");
  // 02:00:41 on 15 January in Kolkata is 20:30:41 UTC on the 14th.
  expect(beats(m, 1, T, "Asia/Kolkata")[0]?.at).toBe(Date.UTC(2026, 0, 14, 20, 30, 41));
});
