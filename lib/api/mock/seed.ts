/**
 * 51 §5 — `seed()`, with the clock injected.
 *
 * Every timestamp is an offset from `clock.now()`, and every wall-clock date is resolved in
 * `clock.timeZone()` rather than in the host's own zone (see `engine/oncall.ts`).
 *
 * **The last two lines are load-bearing (§5.8).** First every incident is denormalised — its
 * monitor's name, its policy, and a matching `Outage` pushed onto the monitor, which is what
 * makes the uptime, day-bar and chart history show anything at all. Then `seedLedger` is
 * replayed over `[...db.incidents].reverse()` filtered to leaders: that order is what fixes
 * `db.seq` and `db.team.paid_sent`.
 */

import type { Clock, Ms } from "@/lib/clock";
import { priceOf } from "@/lib/config";
import type { RegionId } from "@/lib/constants/domain";
import { DAY, HOUR, MIN } from "@/lib/format/time";
import { ymd } from "@/lib/format/time";
import { AUDIT_IP, polOfMon, type Db } from "./db";
import { applyLimit } from "./engine/limits";
import type { AuditEntry } from "../contracts/audit";
import type { Incident } from "../contracts/incident";
import type { Monitor } from "../contracts/monitor";
import type { CauseCode } from "../contracts/scalars";
import { seedLedger } from "./engine/escalation";
import { fromLocal, partsIn } from "./engine/oncall";

type MonitorSeed = Partial<Monitor> & Pick<Monitor, "id" | "name" | "type" | "target" | "interval">;

type IncidentSeed = Partial<Incident> &
  Pick<Incident, "started" | "detected"> & { votes?: Incident["votes"] };

export function seed(clock: Clock): Db {
  const T0 = clock.now();
  const tz = clock.timeZone();

  /** `d` days ago, at local wall-clock `t`. */
  const at = (d: number, t: string): Ms => {
    const p = partsIn(T0 - d * DAY, tz);
    const [h = 0, mi = 0, s = 0] = t.split(":").map(Number);
    return fromLocal(tz, p.year, p.month - 1, p.day, h, mi, s);
  };

  const mk = (o: MonitorSeed): Monitor => ({
    timeout: 10,
    regions: ["sgp", "fra", "iad"],
    quorum: 2,
    confirm: 1,
    spec: {},
    tags: [],
    group: "",
    policy: "",
    status: "up",
    since: T0 - 11 * DAY,
    paused: false,
    managed: "console",
    key: "",
    base: { sgp: 184, fra: 171, iad: 203 },
    outages: [],
    created: T0 - 120 * DAY,
    version: 1,
    ...o,
  });

  const now0 = partsIn(T0, tz);
  const p70 = partsIn(T0 - 70 * DAY, tz);
  /** The Monday of the week 70 days ago. */
  const mon0 = fromLocal(tz, p70.year, p70.month - 1, p70.day - ((p70.weekday + 6) % 7));
  /** The NEXT Saturday at local 02:00 — `|| 7` deliberately skips today. */
  const sat = fromLocal(
    tz,
    now0.year,
    now0.month - 1,
    now0.day + ((6 - now0.weekday + 7) % 7 || 7),
    2,
    0,
    0,
  );
  /** The most recent Monday at local 09:00, pulled back a week if it lands in the future. */
  const mondayOffset = (now0.weekday + 6) % 7;
  let lastMon = fromLocal(tz, now0.year, now0.month - 1, now0.day - mondayOffset, 9, 0, 0);
  if (lastMon > T0) {
    lastMon = fromLocal(tz, now0.year, now0.month - 1, now0.day - mondayOffset - 7, 9, 0, 0);
  }

  const I = (id: string, monitor: string, cause: CauseCode, o: IncidentSeed): Incident => ({
    id,
    monitor,
    cause,
    severity: "critical",
    votes: {},
    group: "grp_" + id.slice(4),
    lead: true,
    name: "",
    policy: "",
    ...o,
  });

  const v3 = (c: CauseCode): Partial<Record<RegionId, CauseCode>> => ({ sgp: c, fra: c, iad: c });

  const db: Db = {
    seq: 100,
    incN: 7,
    monN: 60,
    me: "u_17",
    sso: null,
    ssoDomains: [{ domain: "example.com", token: "upcause-verify=7c1e9a40b2", ok: false }],
    ssoTries: {},
    sub: {
      plan: "pro",
      state: "active",
      per: "month",
      since: T0 - 96 * DAY,
      renews: T0 + 11 * DAY,
      tries: 0,
      retry: null,
    },
    invoices: [0, 1, 2].map((k) => ({
      id: "inv_" + (1042 - k),
      at: T0 - (19 + 30 * k) * DAY,
      plan: "pro" as const,
      per: "month" as const,
      amount: priceOf("pro", "month") ?? 0,
      state: "paid" as const,
    })),
    certs: {},
    domains: {},
    storm: null,
    notifs: [],
    team: {
      id: "t_9",
      name: "Example Shop",
      plan: "pro",
      assistant: true,
      paid_sent: 6,
      tokens: 12400,
    },
    users: [
      { id: "u_17", name: "Priya Nair", email: "priya@example.com", role: "owner" },
      { id: "u_23", name: "Leon Bauer", email: "leon@example.com", role: "admin" },
      { id: "u_31", name: "Amara Okafor", email: "amara@example.com", role: "member" },
      { id: "u_40", name: "Finance", email: "finance@example.com", role: "viewer" },
    ],
    contacts: [
      {
        id: "cm_1",
        user: "u_17",
        kind: "phone",
        address: "+14155550142",
        label: "Mobile",
        verified: true,
      },
      {
        id: "cm_2",
        user: "u_17",
        kind: "push",
        address: "device-1",
        label: "Priya's phone",
        verified: true,
      },
      {
        id: "cm_3",
        user: "u_23",
        kind: "push",
        address: "device-2",
        label: "Leon's phone",
        verified: true,
      },
      {
        id: "cm_4",
        user: "u_23",
        kind: "phone",
        address: "+4915155501234",
        label: "Mobile",
        verified: true,
      },
      {
        id: "cm_5",
        user: "u_17",
        kind: "phone",
        address: "+14155550199",
        label: "Work phone",
        verified: false,
      },
    ],
    groups: [
      { id: "g_1", name: "Shop", key: "shop" },
      { id: "g_2", name: "Internal", key: "internal" },
    ],
    integrations: [
      { id: "int_2", kind: "slack_app", name: "#incidents", hint: "#incidents" },
      { id: "int_3", kind: "discord", name: "Discord on-call", hint: "discord.com" },
      { id: "int_4", kind: "webhook", name: "Ops webhook", hint: "hooks.example.com" },
    ],
    schedules: [
      {
        id: "sch_3",
        name: "Primary",
        tz,
        start: ymd(mon0, tz),
        handoff: 540,
        days: 7,
        members: ["u_23", "u_31", "u_17"],
        overrides: [{ id: "ovr_1", user: "u_17", from: sat - 8 * HOUR, to: sat + 6 * HOUR }],
      },
    ],
    policies: [
      {
        id: "pol_5",
        name: "Checkout",
        default: false,
        repeat: 1,
        steps: [
          { wait: 0, sev: "warning", targets: [{ kind: "integration", id: "int_2" }] },
          {
            wait: 300,
            targets: [
              { kind: "schedule", id: "sch_3", channels: ["push", "email", "whatsapp"] },
              { kind: "integration", id: "int_2" },
              { kind: "integration", id: "int_3" },
            ],
          },
          { wait: 300, targets: [{ kind: "user", id: "u_17", channels: ["call", "sms"] }] },
          {
            wait: 300,
            targets: [
              { kind: "user", id: "u_17", channels: ["call"] },
              { kind: "user", id: "u_23", channels: ["call"] },
              { kind: "integration", id: "int_2" },
            ],
          },
        ],
      },
      {
        id: "pol_1",
        name: "Default",
        default: true,
        repeat: 0,
        steps: [
          { wait: 0, sev: "warning", targets: [{ kind: "integration", id: "int_2" }] },
          {
            wait: 300,
            targets: [
              { kind: "schedule", id: "sch_3", channels: ["push", "email"] },
              { kind: "integration", id: "int_2" },
            ],
          },
        ],
      },
    ],
    monitors: [
      mk({
        id: "m_42",
        name: "Shop home",
        type: "http",
        target: "https://shop.example.com/",
        interval: 60,
        group: "g_1",
        tags: ["prod"],
        spec: { method: "GET", slow_ms: 1500, slow_for: 3, early_warning: true },
      }),
      mk({
        id: "m_43",
        name: "Shop checkout",
        type: "keyword",
        target: "https://shop.example.com/cart",
        interval: 60,
        group: "g_1",
        tags: ["prod"],
        spec: { method: "GET", keyword: "Add to cart", keyword_mode: "present" },
        base: { sgp: 212, fra: 190, iad: 226 },
      }),
      mk({
        id: "m_44",
        name: "checkout-api",
        type: "http",
        target: "https://api.example.com/v1/checkout",
        interval: 30,
        group: "g_1",
        policy: "pol_5",
        tags: ["prod", "api"],
        spec: {
          method: "POST",
          expect_status: "200",
          asserts: [
            { source: "json", path: "$.status", op: "eq", value: "ok" },
            { source: "json", path: "$.total", op: "gt", value: "0" },
          ],
          headers: ["Authorization"],
          has_body: true,
          slow_ms: 800,
          slow_for: 3,
        },
        base: { sgp: 231, fra: 204, iad: 248 },
      }),
      mk({
        id: "m_45",
        name: "Database port",
        type: "tcp",
        target: "db.example.com:5432",
        interval: 60,
        group: "g_2",
        base: { sgp: 31, fra: 28, iad: 35 },
      }),
      mk({
        id: "m_46",
        name: "Gateway",
        type: "icmp",
        target: "203.0.113.9",
        interval: 60,
        group: "g_2",
        base: { sgp: 31, fra: 12, iad: 44 },
      }),
      mk({
        id: "m_47",
        name: "Shop certificate",
        type: "ssl",
        target: "shop.example.com:443",
        interval: 600,
        spec: { ssl_warn_days: 14, expiry_days: 62 },
        base: { sgp: 96, fra: 88, iad: 104 },
      }),
      mk({
        id: "m_48",
        name: "Apex DNS",
        type: "dns",
        target: "example.com",
        interval: 300,
        spec: { record: "A", expect: ["203.0.113.10"] },
        base: { sgp: 12, fra: 9, iad: 14 },
      }),
      mk({
        id: "m_49",
        name: "example.com domain",
        type: "domain",
        target: "example.com",
        interval: 86400,
        regions: ["fra"],
        quorum: 1,
        spec: { expiry_days: 211 },
      }),
      mk({
        id: "m_58",
        name: "Nightly backup",
        type: "cron",
        target: "",
        interval: 86400,
        regions: [],
        quorum: 1,
        group: "g_2",
        managed: "code",
        key: "nightly-backup",
        spec: { grace_s: 1800, checkin_rev: 1 },
      }),
      mk({
        id: "m_50",
        name: "Home page speed",
        type: "perf",
        target: "https://shop.example.com/",
        interval: 86400,
        regions: ["fra"],
        quorum: 1,
        spec: {
          budget: { lcp_ms: 2500, cls_x1000: 100, tbt_ms: 300 },
          perf: { lcp_ms: 1840, cls_x1000: 40, tbt_ms: 120, weight_kb: 1320 },
        },
      }),
      mk({
        id: "m_51",
        name: "Staging site",
        type: "http",
        target: "https://staging.example.com/",
        interval: 300,
        paused: true,
        status: "pending",
        spec: { method: "GET" },
      }),
      mk({
        id: "m_52",
        name: "New landing page",
        type: "http",
        target: "https://shop.example.com/launch",
        interval: 180,
        status: "pending",
        since: T0 - 2 * HOUR,
        created: T0 - 2 * HOUR,
        spec: { method: "GET" },
        outages: [{ from: T0 - 2 * HOUR, to: Infinity, cause: "http_404", sev: "critical" }],
      }),
    ],
    incidents: [
      I("inc_7", "m_44", "http_502", {
        started: at(11, "03:01:07"),
        detected: at(11, "03:01:14"),
        paged: at(11, "03:01:36"),
        acked: at(11, "03:07:19"),
        ack_by: "u_17",
        ack_via: "call",
        resolved: at(11, "03:07:38"),
        votes: v3("http_502"),
      }),
      I("inc_6", "m_42", "slow", {
        severity: "warning",
        started: at(19, "14:00:07"),
        detected: at(19, "14:02:07"),
        resolved: at(19, "14:09:07"),
      }),
      I("inc_5", "m_58", "no_checkin", {
        started: at(25, "02:00:41"),
        detected: at(25, "02:30:45"),
        acked: at(25, "02:41:10"),
        ack_by: "u_23",
        ack_via: "console",
        resolved: at(25, "03:10:02"),
      }),
      I("inc_4", "m_44", "timeout", {
        started: at(33, "12:03:20"),
        detected: at(33, "12:03:40"),
        acked: at(33, "12:05:10"),
        ack_by: null,
        ack_via: "slack",
        resolved: at(33, "12:09:08"),
        votes: v3("timeout"),
        group: "grp_2",
        lead: false,
      }),
      I("inc_3", "m_43", "timeout", {
        started: at(33, "12:03:11"),
        detected: at(33, "12:03:31"),
        acked: at(33, "12:05:10"),
        ack_by: null,
        ack_via: "slack",
        resolved: at(33, "12:09:08"),
        votes: v3("timeout"),
        group: "grp_2",
        lead: false,
      }),
      I("inc_2", "m_42", "timeout", {
        started: at(33, "12:03:07"),
        detected: at(33, "12:03:27"),
        acked: at(33, "12:05:10"),
        ack_by: null,
        ack_via: "slack",
        resolved: at(33, "12:09:07"),
        votes: v3("timeout"),
      }),
      I("inc_1", "m_47", "cert_expiring", {
        severity: "warning",
        started: at(47, "09:10:00"),
        detected: at(47, "09:10:02"),
        resolved: at(45, "16:20:00"),
      }),
    ],
    windows: [
      {
        id: "mw_1",
        scope: "group",
        sid: "g_1",
        from: sat,
        to: sat + HOUR,
        repeat: "weekly",
        tz,
        note: "Weekly deploy window",
      },
    ],
    pages: [
      {
        id: "sp_1",
        slug: "example-shop",
        title: "Example Shop",
        published: true,
        subscribers: 128,
        components: [
          { name: "Website", monitor: "m_42" },
          { name: "Checkout API", monitor: "m_44" },
        ],
        domains: [
          {
            id: "dom_1",
            host: "status.example.com",
            state: "live",
            token: "uptime-verify=9f2c41d07ab35e68",
          },
        ],
        updates: [
          {
            id: "upd_2",
            state: "resolved",
            title: "Errors at checkout",
            body: "Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back.",
            at: at(11, "03:12:00"),
          },
          {
            id: "upd_1",
            state: "investigating",
            title: "Errors at checkout",
            body: "We are looking into errors at checkout. Some orders may fail.",
            at: at(11, "03:04:00"),
          },
        ],
      },
    ],
    reports: [
      {
        id: "rep_1",
        cadence: "weekly",
        tz,
        send_at: 540,
        recipients: ["priya@example.com", "finance@example.com"],
        last: lastMon,
      },
    ],
    keys: [
      {
        id: "key_1",
        name: "CI pipeline",
        scopes: ["read", "write", "admin"],
        created: T0 - 60 * DAY,
        used: T0 - 2 * HOUR,
      },
      {
        id: "key_2",
        name: "Grafana",
        scopes: ["read"],
        created: T0 - 31 * DAY,
        used: T0 - 4 * MIN,
      },
    ],
    audit: (
      [
        {
          at: T0 - 2 * HOUR,
          actor: "u_17",
          via: "console",
          action: "monitor.create",
          object: "m_52",
        },
        {
          at: T0 - 26 * HOUR,
          actor: "key_1",
          via: "code",
          action: "monitor.update",
          object: "m_58",
        },
        {
          at: at(5, "16:12:00"),
          actor: "u_17",
          via: "console",
          action: "policy.put",
          object: "Checkout",
        },
        {
          at: at(6, "10:40:00"),
          actor: "u_23",
          via: "console",
          action: "window.create",
          object: "mw_1",
        },
        {
          at: at(8, "11:05:00"),
          actor: "u_17",
          via: "assistant",
          action: "monitor.update",
          object: "m_51",
        },
        {
          at: at(11, "03:12:00"),
          actor: "u_17",
          via: "console",
          action: "status_page.update",
          object: "upd_2",
        },
        {
          at: at(20, "09:30:00"),
          actor: "u_17",
          via: "console",
          action: "member.invite",
          object: "amara@example.com",
        },
        {
          at: at(31, "15:02:00"),
          actor: "u_23",
          via: "api",
          action: "api_key.create",
          object: "key_2",
        },
      ] satisfies Omit<AuditEntry, "ip">[]
    ).map((a) => ({ ip: AUDIT_IP, ...a })),
  };

  db.incidents.forEach((i) => {
    const m = db.monitors.find((x) => x.id === i.monitor);
    if (!m) return;
    i.name = m.name;
    i.policy = polOfMon(db, m)?.id ?? "";
    m.outages.push({
      from: i.started,
      to: i.resolved ?? Infinity,
      cause: i.cause,
      sev: i.severity,
    });
  });
  [...db.incidents]
    .reverse()
    .filter((i) => i.lead)
    .forEach((i) => seedLedger(db, i, tz));

  applyLimit(db);
  return db;
}
