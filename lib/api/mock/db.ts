/**
 * §5.8 — the single mutable `Db`, its seeded-once guard, and the small selectors 51 §6 defines
 * over it.
 *
 * The module-level `seeded` flag is load-bearing: React 19 StrictMode double-invokes the effect
 * that builds the console store, and a second `seed()` would drift `db.seq`, `db.incN` and
 * `db.team.paid_sent` — the three counters the ledger replay consumes.
 */

import type { Clock, Ms } from "@/lib/clock";
import { PLANS, type Plan } from "@/lib/constants/domain";
import { RANK, type Role, type ViaCode } from "@/lib/constants/roles";
import type { AuditEntry } from "../contracts/audit";
import type { Incident } from "../contracts/incident";
import type { Integration } from "../contracts/integration";
import type { MaintenanceWindow } from "../contracts/maintenance";
import type { Group, Monitor } from "../contracts/monitor";
import type { Notification } from "../contracts/notification";
import type { Policy } from "../contracts/policy";
import type { Report } from "../contracts/report";
import type { AuditVia, DisplayStatus, IncidentState } from "../contracts/scalars";
import type { Schedule } from "../contracts/schedule";
import type { StatusPage } from "../contracts/status-page";
import type { Invoice, Subscription } from "../contracts/billing";
import type {
  ApiKey,
  ContactMethod,
  SsoConnection,
  SsoDomain,
  Team,
  TeamMember,
} from "../contracts/team";

/** 51 §4.15. */
export interface Db {
  /** Monotonic id counter used by `nid()`. Seeded at 100. */
  seq: number;
  /** Incident counter used by `openIncident` — `"inc_" + ++incN`. Seeded at 7. */
  incN: number;
  /** Monitor counter used by `addMonitor` — `"m_" + ++monN`. Seeded at 60. */
  monN: number;
  /** Current user id. */
  me: string;
  sso: SsoConnection | null;
  ssoDomains: SsoDomain[];
  ssoTries: Record<string, number>;
  sub: Subscription;
  invoices: Invoice[];
  certs: Record<string, Ms>;
  domains: Record<string, Ms>;
  storm: { since: Ms; n: number; ended: Ms | null } | null;
  notifs: Notification[];
  team: Team;
  users: TeamMember[];
  contacts: ContactMethod[];
  groups: Group[];
  integrations: Integration[];
  schedules: Schedule[];
  policies: Policy[];
  monitors: Monitor[];
  /** Newest first. */
  incidents: Incident[];
  windows: MaintenanceWindow[];
  pages: StatusPage[];
  reports: Report[];
  keys: ApiKey[];
  /** Newest first — `audit()` unshifts. */
  audit: AuditEntry[];
}

/** Everything a mock repository is handed. One instance per `createMockApi()` call. */
export interface MockContext {
  readonly db: Db;
  readonly clock: Clock;
  /** How the current actor is acting; written into every audit row. `assistant.confirm` flips it. */
  via: ViaCode;
  /** Bumps `getVersion()` and notifies subscribers. Called after every mutation. */
  touch(): void;
}

/* ── The seeded-once guard ─────────────────────────────────────────────────── */

let shared: Db | null = null;

/** The process-wide `Db`. `make` runs exactly once, however many times this is called. */
export const sharedDb = (make: () => Db): Db => (shared ??= make());

/** Tests only — drops the singleton so the next `sharedDb()` reseeds. */
export const resetSharedDb = (): void => {
  shared = null;
};

/* ── Selectors (51 §6) ─────────────────────────────────────────────────────── */

export const monOf = (db: Db, id: string): Monitor | undefined =>
  db.monitors.find((m) => m.id === id);

export const userOf = (db: Db, id: string): TeamMember | undefined =>
  db.users.find((u) => u.id === id);

export const meOf = (db: Db): TeamMember | undefined => userOf(db, db.me);

export const defPol = (db: Db): Policy | undefined =>
  db.policies.find((p) => p.default) ?? db.policies[0];

export const policyOf = (db: Db, inc: Pick<Incident, "policy">): Policy | undefined =>
  db.policies.find((p) => p.id === inc.policy) ?? defPol(db);

export const polOfMon = (db: Db, m: Pick<Monitor, "policy">): Policy | undefined =>
  db.policies.find((p) => p.id === m.policy) ?? defPol(db);

export const groupName = (db: Db, id: string): string =>
  db.groups.find((g) => g.id === id)?.name ?? "";

export const planOf = (db: Db): Plan => PLANS[db.team.plan];

export const can = (db: Db, r: Role): boolean => {
  const role = meOf(db)?.role;
  return role !== undefined && RANK[role] >= RANK[r];
};

/** The only place `"paused"` appears as a status; `Monitor.paused` is a separate boolean. */
export const mstat = (m: Pick<Monitor, "paused" | "status" | "byplan" | "never" | "fresh">): DisplayStatus =>
  m.byplan || m.paused ? "paused" : m.never ? "pending" : m.fresh ? "pending" : m.status;

export const istate = (i: Pick<Incident, "resolved" | "acked">): IncidentState =>
  i.resolved ? "resolved" : i.acked ? "acknowledged" : "open";

/**
 * The stand-in an incident gets when its monitor was deleted. Complete rather than partial —
 * 51 §6 notes the source's object is missing `created`/`status`/`interval`/`paused`/`group`/
 * `tags`, which forces a guard into every consumer. Filling them in is cheaper than the guards.
 */
export const imon = (db: Db, i: Pick<Incident, "monitor" | "name">): Monitor =>
  monOf(db, i.monitor) ?? {
    id: "",
    name: i.name || "Deleted monitor",
    type: "http",
    target: "",
    interval: 60,
    timeout: 10,
    regions: [],
    quorum: 1,
    confirm: 1,
    spec: {},
    tags: [],
    group: "",
    policy: "",
    status: "pending",
    since: 0,
    paused: false,
    managed: "console",
    key: "",
    base: {},
    outages: [],
    created: 0,
    version: 1,
    gone: true,
  };

/** Users first, then API keys, then the raw id. */
export const actorName = (db: Db, a: string): string =>
  userOf(db, a)?.name ?? db.keys.find((k) => k.id === a)?.name ?? a;

/** The demo's one IP, as the seed's `.map()` defaults it. */
export const AUDIT_IP = "203.0.113.24";

export const pushAudit = (db: Db, at: Ms, via: AuditVia, action: string, object: string): void => {
  db.audit.unshift({ at, actor: db.me, via, action, object, ip: AUDIT_IP });
};
