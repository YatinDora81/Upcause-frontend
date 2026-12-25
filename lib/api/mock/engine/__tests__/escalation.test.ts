import { test, expect } from "bun:test";
import { frozenClock } from "@/lib/clock";
import type { Incident } from "@/lib/api/contracts/incident";
import type { Policy } from "@/lib/api/contracts/policy";
import type { Db } from "@/lib/api/mock/db";
import { fire, recover, stepsFor, targetsFor } from "@/lib/api/mock/engine/escalation";
import { noise } from "@/lib/api/mock/engine/rng";
import { seed } from "@/lib/api/mock/seed";

const UTC = "UTC";
const T = Date.UTC(2026, 0, 15, 12, 0, 0);
const fresh = (): Db => seed(frozenClock(T, UTC));

const pol = (db: Db, id: string): Policy => {
  const p = db.policies.find((x) => x.id === id);
  if (!p) throw new Error("missing policy " + id);
  return p;
};

const inc = (db: Db, id: string): Incident => {
  const i = db.incidents.find((x) => x.id === id);
  if (!i) throw new Error("missing incident " + id);
  return i;
};

/* ── stepsFor ───────────────────────────────────────────────────────────── */

test("a critical route is every step that is not flagged warning", () => {
  const db = fresh();
  expect(stepsFor(pol(db, "pol_5"), "critical").map((s) => s.wait)).toEqual([300, 300, 300]);
  expect(stepsFor(pol(db, "pol_1"), "critical").map((s) => s.wait)).toEqual([300]);
});

test("a warning walks only the warning route", () => {
  const db = fresh();
  expect(stepsFor(pol(db, "pol_5"), "warning")).toEqual([
    { wait: 0, sev: "warning", targets: [{ kind: "integration", id: "int_2" }] },
  ]);
});

test("with no warning route the first critical step is reused, minus the paid channels", () => {
  const p: Policy = {
    id: "x",
    name: "x",
    default: false,
    repeat: 0,
    steps: [
      { wait: 0, targets: [{ kind: "user", id: "u_17", channels: ["call", "sms", "email"] }] },
      { wait: 300, targets: [] },
    ],
  };
  expect(stepsFor(p, "warning")).toEqual([
    { wait: 0, sev: "warning", targets: [{ kind: "user", id: "u_17", channels: ["email"] }] },
  ]);
});

test("a target with no channels is rewritten with an empty array, not left undefined", () => {
  const p: Policy = {
    id: "x",
    name: "x",
    default: false,
    repeat: 0,
    steps: [{ wait: 0, targets: [{ kind: "integration", id: "int_2" }] }],
  };
  expect(stepsFor(p, "warning")[0]?.targets[0]?.channels).toEqual([]);
});

test("a policy with only a warning route has no critical route at all", () => {
  const p: Policy = {
    id: "y",
    name: "y",
    default: false,
    repeat: 0,
    steps: [{ wait: 0, sev: "warning", targets: [] }],
  };
  expect(stepsFor(p, "critical")).toEqual([]);
  expect(stepsFor(p, "warning")).toEqual([{ wait: 0, sev: "warning", targets: [] }]);
});

/* ── targetsFor ─────────────────────────────────────────────────────────── */

test("the schedule target resolves through the rotation and masks the address", () => {
  const db = fresh();
  // u_31 (Amara) is on call at T and has no verified push or phone contact, so only email.
  expect(targetsFor(db, pol(db, "pol_5"), "critical", 0, T, UTC)).toEqual([
    { user: "u_31", channel: "email", hint: "a…@example.com" },
    { integration: "int_2", channel: "slack", hint: "#incidents" },
    { integration: "int_3", channel: "discord", hint: "Discord on-call" },
  ]);
});

test("sms, whatsapp and call all resolve against the FIRST verified phone contact", () => {
  const db = fresh();
  expect(targetsFor(db, pol(db, "pol_5"), "critical", 1, T, UTC)).toEqual([
    { user: "u_17", contact: "cm_1", channel: "call", hint: "…0142" },
    { user: "u_17", contact: "cm_1", channel: "sms", hint: "…0142" },
  ]);
});

test("push fans out to every registered device, other kinds take only the first", () => {
  const db = fresh();
  db.contacts.push({
    id: "cm_9",
    user: "u_17",
    kind: "push",
    address: "device-9",
    label: "Tablet",
    verified: true,
  });
  const p: Policy = {
    id: "z",
    name: "z",
    default: false,
    repeat: 0,
    steps: [{ wait: 0, targets: [{ kind: "user", id: "u_17", channels: ["push", "sms"] }] }],
  };
  expect(targetsFor(db, p, "critical", 0, T, UTC)).toEqual([
    { user: "u_17", contact: "cm_2", channel: "push", hint: "Priya's phone" },
    { user: "u_17", contact: "cm_9", channel: "push", hint: "Tablet" },
    { user: "u_17", contact: "cm_1", channel: "sms", hint: "…0142" },
  ]);
});

test("an unverified contact is never used for paging", () => {
  const db = fresh();
  // cm_5 is Priya's unverified "Work phone"; cm_1 is the verified one that wins.
  const p: Policy = {
    id: "z",
    name: "z",
    default: false,
    repeat: 0,
    steps: [{ wait: 0, targets: [{ kind: "user", id: "u_17", channels: ["sms"] }] }],
  };
  expect(targetsFor(db, p, "critical", 0, T, UTC)).toEqual([
    { user: "u_17", contact: "cm_1", channel: "sms", hint: "…0142" },
  ]);
  db.contacts = db.contacts.filter((c) => c.id !== "cm_1");
  expect(targetsFor(db, p, "critical", 0, T, UTC)).toEqual([]);
});

test("an empty channel list falls back to push and email", () => {
  const db = fresh();
  const p: Policy = {
    id: "z",
    name: "z",
    default: false,
    repeat: 0,
    steps: [{ wait: 0, targets: [{ kind: "user", id: "u_23", channels: [] }] }],
  };
  expect(targetsFor(db, p, "critical", 0, T, UTC)).toEqual([
    { user: "u_23", contact: "cm_3", channel: "push", hint: "Leon's phone" },
    { user: "u_23", channel: "email", hint: "l…@example.com" },
  ]);
});

test("duplicate user + contact + channel combinations are written once", () => {
  const db = fresh();
  const p: Policy = {
    id: "z",
    name: "z",
    default: false,
    repeat: 0,
    steps: [
      {
        wait: 0,
        targets: [
          { kind: "user", id: "u_17", channels: ["email"] },
          { kind: "user", id: "u_17", channels: ["email"] },
          { kind: "integration", id: "int_2" },
          { kind: "integration", id: "int_2" },
        ],
      },
    ],
  };
  expect(targetsFor(db, p, "critical", 0, T, UTC)).toHaveLength(2);
});

test("an unknown user, integration or step index resolves to nothing", () => {
  const db = fresh();
  expect(targetsFor(db, pol(db, "pol_1"), "critical", 9, T, UTC)).toEqual([]);
  const p: Policy = {
    id: "z",
    name: "z",
    default: false,
    repeat: 0,
    steps: [
      {
        wait: 0,
        targets: [
          { kind: "user", id: "u_nope", channels: ["email"] },
          { kind: "integration", id: "int_nope" },
          { kind: "schedule", id: "sch_nope" },
        ],
      },
    ],
  };
  expect(targetsFor(db, p, "critical", 0, T, UTC)).toEqual([]);
});

/* ── fire and recover ───────────────────────────────────────────────────── */

test("fire writes one row per target, 1-based for critical and 0 for warnings", () => {
  const db = fresh();
  const before = db.notifs.length;
  const i = inc(db, "inc_7");
  fire(db, i, 1, T, UTC);
  const rows = db.notifs.slice(before);
  expect(rows.map((r) => r.step)).toEqual([2, 2]);
  expect(rows.map((r) => r.channel)).toEqual(["call", "sms"]);
  expect(i.step).toBe(1);
  expect(i.stepAt).toBe(T);

  const warn = inc(db, "inc_6");
  const mark = db.notifs.length;
  fire(db, warn, 0, T, UTC);
  expect(db.notifs.slice(mark).map((r) => r.step)).toEqual([0]);
});

test("a sent row carries its provider and a deterministic delivery delay", () => {
  const db = fresh();
  const before = db.notifs.length;
  fire(db, inc(db, "inc_7"), 1, T, UTC);
  const call = db.notifs[before];
  expect(call?.provider).toBe("twilio1");
  expect(call?.status).toBe("sent");
  expect(call?.reason).toBe("");
  expect(call?.at).toBe(T);
  // `nid` increments db.seq before `noise(db.seq)` is read in the same object literal, so the
  // jitter is drawn from the POST-increment seed — 130, not 129.
  expect(call?.id).toBe("ntf_130");
  expect(call?.sent_at).toBe(T + 300 + Math.round(noise(130) * 1500));
  expect(call?.sent_at).toBe(T + 597);
});

test("paid channels are skipped with reason plan on Free and reason quota at the cap", () => {
  const db = fresh();
  db.team.plan = "free";
  let before = db.notifs.length;
  fire(db, inc(db, "inc_7"), 1, T, UTC);
  expect(db.notifs.slice(before).map((r) => [r.status, r.reason, r.provider, r.sent_at])).toEqual([
    ["skipped", "plan", "", 0],
    ["skipped", "plan", "", 0],
  ]);

  db.team.plan = "pro";
  db.team.paid_sent = 300;
  before = db.notifs.length;
  fire(db, inc(db, "inc_7"), 1, T, UTC);
  expect(db.notifs.slice(before).map((r) => r.reason)).toEqual(["quota", "quota"]);
  expect(db.team.paid_sent).toBe(300);
});

test("a sent paid message increments the monthly counter before the row is written", () => {
  const db = fresh();
  const was = db.team.paid_sent;
  fire(db, inc(db, "inc_7"), 1, T, UTC);
  expect(db.team.paid_sent).toBe(was + 2);
});

test("recover clones what was really sent, never a phone call, deduped", () => {
  const db = fresh();
  const i = inc(db, "inc_7");
  const before = db.notifs.length;
  recover(db, i, T);
  const rows = db.notifs.slice(before);
  expect(rows.every((r) => r.kind === "up")).toBe(true);
  expect(rows.every((r) => r.step === 0)).toBe(true);
  expect(rows.every((r) => r.at === T && r.sent_at === T + 400)).toBe(true);
  expect(rows.some((r) => r.channel === "call")).toBe(false);
  expect(rows.map((r) => r.channel)).toEqual([
    "push",
    "email",
    "whatsapp",
    "slack",
    "discord",
    "sms",
  ]);
});

test("recover ignores skipped rows", () => {
  const db = fresh();
  db.notifs.forEach((n) => {
    if (n.grp === "grp_6") {
      n.status = "skipped";
      n.reason = "plan";
    }
  });
  const before = db.notifs.length;
  recover(db, inc(db, "inc_6"), T);
  expect(db.notifs.length).toBe(before);
});

/* ── seedLedger, as replayed by seed() ──────────────────────────────────── */

test("the seeded replay leaves exactly the counters the sample data depends on", () => {
  const db = fresh();
  expect(db.notifs).toHaveLength(29);
  expect(db.seq).toBe(129);
  expect(db.incN).toBe(7);
  expect(db.monN).toBe(60);
  expect(db.team.paid_sent).toBe(9);
});

test("the leader of grp_7 walked two steps and then recovered", () => {
  const db = fresh();
  const rows = db.notifs.filter((n) => n.grp === "grp_7");
  expect(rows.map((r) => r.id)).toEqual([
    "ntf_117",
    "ntf_118",
    "ntf_119",
    "ntf_120",
    "ntf_121",
    "ntf_122",
    "ntf_123",
    "ntf_124",
    "ntf_125",
    "ntf_126",
    "ntf_127",
    "ntf_128",
    "ntf_129",
  ]);
  expect(rows.filter((r) => r.kind === "down").map((r) => r.step)).toEqual([1, 1, 1, 1, 1, 2, 2]);
  const i = inc(db, "inc_7");
  // The second step fired `wait * 1000` after the first, and the recovery 2 s after `resolved`.
  expect(rows[5]?.at).toBe((i.paged ?? 0) + 300_000);
  expect(rows[7]?.at).toBe((i.resolved ?? 0) + 2000);
});

test("a warning fires exactly one step, and the two followers never page", () => {
  const db = fresh();
  expect(db.notifs.filter((n) => n.grp === "grp_6" && n.kind === "down")).toHaveLength(1);
  expect(db.notifs.filter((n) => n.grp === "grp_1" && n.kind === "down")).toHaveLength(1);
  // inc_3 and inc_4 are followers inside grp_2; only the leader's rows exist.
  expect(db.notifs.filter((n) => n.grp === "grp_2" && n.kind === "down")).toHaveLength(3);
  expect(db.notifs.filter((n) => n.grp === "grp_3")).toHaveLength(0);
  expect(db.notifs.filter((n) => n.grp === "grp_4")).toHaveLength(0);
});
