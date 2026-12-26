/**
 * §5.5 — the contract that does not change.
 *
 * Every method returns `Result<T>` and never throws. Every repository is isomorphic: safe in a
 * Server Component and in the browser, which is what makes "move this route to the server
 * later" a fifteen-line change. Views branch on `capabilities`, never on which implementation
 * they were handed.
 */

import type { Page, Result } from "./result";
import type {
  AuditQuery,
  ChartQuery,
  CheckQuery,
  IncidentQuery,
  InsightsQuery,
  MonitorQuery,
  UptimeQuery,
} from "./queries";
import type { Beat, ChartSeries, Check, DayBar, ProbeOutcome } from "./check";
import type { Group, GroupInput, Monitor, MonitorInput, MonitorPatch } from "./monitor";
import type { Incident, IncidentDetail } from "./incident";
import type { Notification } from "./notification";
import type { Policy, PolicyInput } from "./policy";
import type { OverrideInput, Schedule, ScheduleInput, Shift } from "./schedule";
import type { Integration, IntegrationInput, IntegrationTest } from "./integration";
import type { MaintenanceInput, WindowOccurrence } from "./maintenance";
import type { DomainInput, StatusPage, StatusPageInput, UpdateInput } from "./status-page";
import type {
  ApiKey,
  ApiKeyCreated,
  ApiKeyInput,
  ContactInput,
  ContactMethod,
  InviteInput,
  Session,
  SsoConnection,
  SsoInput,
  Team,
  TeamMember,
  VerificationCodeSent,
} from "./team";
import type { AuditEntry } from "./audit";
import type { PlanSnapshot } from "./plan";
import type {
  InsightsOverview,
  RegionStat,
  Report,
  ReportInput,
  ReportPreview,
  WeekStat,
} from "./report";
import type { AssistantAnswer, AssistantRun } from "./assistant";
import type { AckSnapshotDto, PublicStatusSnapshotDto } from "./wire";
import type { CauseCode, Ms, Role, Severity, ViaCode } from "./scalars";
import type { BillingRepository, PayFailResult } from "./billing";

export type { BillingRepository, PayFailResult } from "./billing";
import type { SitesSnapshot } from "./site";
import type { SsoDomain } from "./team";

export interface MonitorRepository {
  list(q?: MonitorQuery): Promise<Result<Page<Monitor>>>;
  get(id: string): Promise<Result<Monitor>>;
  create(input: MonitorInput): Promise<Result<Monitor>>;
  /** `target` is immutable on edit: the server force-restores old.target. */
  update(id: string, input: MonitorPatch): Promise<Result<Monitor>>;
  remove(id: string): Promise<Result<void>>;
  pause(id: string, paused: boolean): Promise<Result<Monitor>>;
  /** Synthetic today; a real probe run later. Same contract either way. */
  probe(input: MonitorInput): Promise<Result<ProbeOutcome>>;
  checks(q: CheckQuery): Promise<Result<readonly Check[]>>;
  beats(id: string, count: number): Promise<Result<readonly Beat[]>>;
  chart(q: ChartQuery): Promise<Result<ChartSeries>>;
  uptime(q: UptimeQuery): Promise<Result<number | null>>;
  /** Exactly 90 entries, oldest → newest. */
  dayBars(ids: readonly string[]): Promise<Result<readonly DayBar[]>>;
  /** Cron only: `spec.checkin_rev++`. The old check-in address stops working at once (53 §5.7). */
  rotateCheckin(id: string): Promise<Result<Monitor>>;
  /** Sites derived from https monitors: certificates and registered domains. */
  sites(): Promise<Result<SitesSnapshot>>;
}

export interface IncidentRepository {
  list(q?: IncidentQuery): Promise<Result<Page<Incident>>>;
  get(id: string): Promise<Result<IncidentDetail>>;
  /** POST /v1/incidents/{id}/acknowledge — one ack covers the whole alert group. */
  acknowledge(id: string, via: ViaCode): Promise<Result<readonly Incident[]>>;
  acknowledgeAll(): Promise<Result<number>>;
  addNote(id: string, text: string): Promise<Result<Incident>>;
  resolveAll(): Promise<Result<readonly Incident[]>>;
  ledger(group: string): Promise<Result<readonly Notification[]>>;
  evidence(id: string): Promise<Result<readonly Check[]>>;
}

export interface GroupRepository {
  list(): Promise<Result<readonly Group[]>>;
  create(input: GroupInput): Promise<Result<Group>>;
  /** The group's monitors stay and lose the group; they are never deleted with it. */
  remove(id: string): Promise<Result<void>>;
}

export interface OncallRepository {
  schedules(): Promise<Result<readonly Schedule[]>>;
  putSchedule(i: ScheduleInput): Promise<Result<Schedule>>;
  deleteSchedule(id: string): Promise<Result<void>>;
  addOverride(sid: string, o: OverrideInput): Promise<Result<Schedule>>;
  deleteOverride(sid: string, oid: string): Promise<Result<Schedule>>;
  /** Computed, never stored. Uses the VIEWER's timezone, not schedule.tz. */
  shiftAt(sid: string, at: Ms): Promise<Result<Shift | null>>;
  policies(): Promise<Result<readonly Policy[]>>;
  /** Enforces the default-policy invariants (54 §10.3). */
  putPolicy(i: PolicyInput): Promise<Result<readonly Policy[]>>;
  deletePolicy(id: string): Promise<Result<void>>;
  contacts(): Promise<Result<readonly ContactMethod[]>>;
  addContact(c: ContactInput): Promise<Result<ContactMethod>>;
  sendCode(contactId: string): Promise<Result<VerificationCodeSent>>;
  verifyContact(contactId: string, code: string): Promise<Result<ContactMethod>>;
  deleteContact(id: string): Promise<Result<void>>;
}

export interface IntegrationRepository {
  list(): Promise<Result<readonly Integration[]>>;
  /** The token / URL / secret goes in and is never read back. */
  create(i: IntegrationInput): Promise<Result<Integration>>;
  test(id: string): Promise<Result<IntegrationTest>>;
  remove(id: string): Promise<Result<void>>;
}

export interface MaintenanceRepository {
  /** Already advanced to the occurrence that is running or comes next (`winNow`). */
  list(): Promise<Result<readonly WindowOccurrence[]>>;
  create(i: MaintenanceInput): Promise<Result<WindowOccurrence>>;
  remove(id: string): Promise<Result<void>>;
}

export interface StatusPageRepository {
  pages(): Promise<Result<readonly StatusPage[]>>;
  upsertPage(i: StatusPageInput): Promise<Result<StatusPage>>;
  deletePage(id: string): Promise<Result<void>>;
  postUpdate(pid: string, i: UpdateInput): Promise<Result<StatusPage>>;
  addDomain(pid: string, i: DomainInput): Promise<Result<StatusPage>>;
  deleteDomain(pid: string, did: string): Promise<Result<StatusPage>>;
  /** Demo-side DNS check: the record is "found" and the domain goes live. */
  verifyDomain(pid: string, did: string): Promise<Result<StatusPage>>;
  /** Must NOT reveal whether the address was already on the list. */
  subscribe(slug: string, email: string): Promise<Result<void>>;
  /** Public, unauthenticated, server-readable, cacheable. Returns DTOs. */
  publicPage(slug: string): Promise<Result<PublicStatusSnapshotDto | null>>;
}

export interface AckRepository {
  /** GET-safe read for /ack/[id]. ZERO side effects — mail scanners open links. */
  snapshot(id: string): Promise<Result<AckSnapshotDto | null>>;
}

export interface InsightsRepository {
  /** The window and the one immediately before it, plus per-group health. */
  overview(q: InsightsQuery): Promise<Result<InsightsOverview>>;
  /** Twelve weeks, oldest first. */
  trends(): Promise<Result<readonly WeekStat[]>>;
  /** One row per probe region, in `REGIONS` key order. */
  regions(): Promise<Result<readonly RegionStat[]>>;
}

export interface ReportRepository {
  list(): Promise<Result<readonly Report[]>>;
  create(i: ReportInput): Promise<Result<Report>>;
  remove(id: string): Promise<Result<void>>;
  preview(id: string): Promise<Result<ReportPreview>>;
}

export interface TeamRepository {
  members(): Promise<Result<readonly TeamMember[]>>;
  /** No member row is created — an invitation is sent and audited. */
  invite(i: InviteInput): Promise<Result<void>>;
  /** Only an owner can make or change an owner. */
  setRole(id: string, role: Role): Promise<Result<readonly TeamMember[]>>;
  removeMember(id: string): Promise<Result<void>>;
  /** Owner-only, even though the rest of the Team tab is admin-gated. */
  setAssistant(enabled: boolean): Promise<Result<Team>>;
  signOutEverywhere(): Promise<Result<void>>;
}

export interface ApiKeyRepository {
  list(): Promise<Result<readonly ApiKey[]>>;
  /** The secret is returned exactly once and is never readable again. */
  create(i: ApiKeyInput): Promise<Result<ApiKeyCreated>>;
  revoke(id: string): Promise<Result<void>>;
}

export interface SsoRepository {
  get(): Promise<Result<SsoConnection | null>>;
  /** `client_secret` is accepted and discarded; it is never echoed back. */
  put(i: SsoInput): Promise<Result<SsoConnection>>;
  domains(): Promise<Result<readonly SsoDomain[]>>;
  addDomain(domain: string): Promise<Result<SsoDomain>>;
  /** POST /v1/sso/domains/{domain}/check — looks the TXT record up. */
  checkDomain(domain: string): Promise<Result<SsoDomain>>;
  removeDomain(domain: string): Promise<Result<void>>;
}

export interface AuditRepository {
  list(q?: AuditQuery): Promise<Result<Page<AuditEntry>>>;
}

export interface PlanRepository {
  current(): Promise<Result<PlanSnapshot>>;
  /** Owner-only. Demo-side on the mock; a billing call later. Same contract. */
  setPlan(id: PlanSnapshot["plan"]): Promise<Result<PlanSnapshot>>;
}

export interface AssistantRepository {
  /** Describes only. Nothing mutates until `confirm`. */
  ask(text: string): Promise<Result<AssistantAnswer>>;
  /** Needs the member role. Runs every call in the plan and reports one boolean each. */
  confirm(planId: string): Promise<Result<AssistantRun>>;
}

export interface SessionRepository {
  me(): Promise<Result<Session>>;
  team(): Promise<Result<Team>>;
  signOut(): Promise<Result<void>>;
}

/** The three candidates the "Demo: break something" dialog offers (52 §6). */
export interface DemoCandidates {
  /** Prefers `m_44`, else the first monitor that is up. */
  one: Monitor | null;
  /** The first group with more than one monitor up in it. */
  group: Group | null;
  /** Prefers `m_42`, else the first `http` monitor that is up. */
  slow: Monitor | null;
}

/** Demo-only. Present on the real API as a no-op so UI code never branches on `isMock`. */
export interface DemoRepository {
  breakMonitors(ids: readonly string[], cause: CauseCode, sev: Severity): Promise<Result<void>>;
  fixAll(): Promise<Result<{ resolved: number }>>;
  candidates(): Promise<Result<DemoCandidates>>;
  storm(): Promise<Result<number>>;
  exhaustPaid(): Promise<Result<void>>;
  payFail(): Promise<Result<PayFailResult>>;
  reset(): Promise<Result<void>>;
}

export interface ApiCapabilities {
  readonly kind: "mock" | "http";
  readonly canBreakThings: boolean; // the "Demo: break something" button
  readonly realtime: boolean; // today a 1 s local tick; later SSE/WebSocket
}

/** The one object the whole app depends on. */
export interface UpcauseApi {
  readonly capabilities: ApiCapabilities;
  readonly monitors: MonitorRepository;
  readonly incidents: IncidentRepository;
  readonly groups: GroupRepository;
  readonly oncall: OncallRepository;
  readonly integrations: IntegrationRepository;
  readonly maintenance: MaintenanceRepository;
  readonly statusPages: StatusPageRepository;
  readonly ack: AckRepository;
  readonly insights: InsightsRepository;
  readonly reports: ReportRepository;
  readonly team: TeamRepository; // members, invites, roles, switches
  readonly keys: ApiKeyRepository;
  readonly sso: SsoRepository;
  readonly audit: AuditRepository;
  readonly plan: PlanRepository;
  readonly billing: BillingRepository;
  readonly assistant: AssistantRepository;
  readonly session: SessionRepository; // me(), team(), signOut()
  readonly demo: DemoRepository;

  /** Bumps when server state may have changed: after every mutation, and on every engine tick
   *  in mock mode. The store subscribes; views never see which implementation they have. */
  subscribe(listener: () => void): () => void;
  getVersion(): number;
}
