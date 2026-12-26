/**
 * `UpcauseApi` over HTTP. Written in full and **inert**: `lib/api/index.ts` only constructs it
 * when `NEXT_PUBLIC_API_URL` is set, and the shipped config leaves it `""` (§5.6).
 *
 * It exists now so that step 2 of §5.11's swap-in checklist is "point the env var at a server
 * that answers `lib/api/http/endpoints.ts`", not "write the client". Every method here returns
 * `Result` and never throws, every wire value goes through `lib/api/codecs.ts`, and nothing
 * touches `window` — the same instance serves a Server Component inside `use cache` and the
 * browser store.
 */

import type { Clock } from "@/lib/clock";
import type { Result } from "../contracts/result";
import { ok } from "../contracts/result";
import type {
  AckRepository,
  ApiKeyRepository,
  AssistantRepository,
  AuditRepository,
  DemoRepository,
  GroupRepository,
  IncidentRepository,
  InsightsRepository,
  IntegrationRepository,
  MaintenanceRepository,
  MonitorRepository,
  OncallRepository,
  PlanRepository,
  ReportRepository,
  SessionRepository,
  SsoRepository,
  StatusPageRepository,
  TeamRepository,
  UpcauseApi,
} from "../contracts/api";
import type { BillingRepository, BillingSnapshot, Invoice, Subscription } from "../contracts/billing";
import type { SitesSnapshot } from "../contracts/site";
import type { SsoDomain } from "../contracts/team";
import type { AuditQuery, IncidentQuery, MonitorQuery } from "../contracts/queries";
import type {
  AckSnapshotDto,
  ApiKeyCreatedDto,
  ApiKeyDto,
  AssistantAnswerDto,
  AssistantRunDto,
  AuditEntryDto,
  BeatDto,
  ChartSeriesDto,
  CheckDto,
  ContactMethodDto,
  DayBarDto,
  GroupDto,
  IncidentDetailDto,
  IncidentDto,
  InsightsOverviewDto,
  IntegrationDto,
  MonitorDto,
  NotificationDto,
  PageDto,
  PlanSnapshotDto,
  PolicyDto,
  ProbeOutcomeDto,
  PublicStatusSnapshotDto,
  RegionStatDto,
  ReportDto,
  ReportPreviewDto,
  ScheduleDto,
  SessionDto,
  ShiftDto,
  SsoConnectionDto,
  StatusPageDto,
  TeamDto,
  TeamMemberDto,
  VerificationCodeSentDto,
  WeekStatDto,
  WindowOccurrenceDto,
} from "../contracts/wire";
import type { IntegrationTest } from "../contracts/integration";
import { decodeIncidentDetail, decodeMonitor, decodePage, same } from "../codecs";
import { EP } from "./endpoints";
import type { Query } from "./transport";
import { createTransport } from "./transport";

export interface HttpApiOptions {
  readonly baseUrl: string;
  readonly clock: Clock;
}

/** `GET` of an optional resource: 404 is an answer, not a failure. */
const orNull = <T>(r: Result<T>): Result<T | null> =>
  r.ok || r.error.code !== "not_found" ? r : ok(null);

const monitorQuery = (q?: MonitorQuery): Query | undefined =>
  q && {
    q: q.q,
    status: q.status,
    type: q.type,
    group: q.group,
    cursor: q.cursor,
    limit: q.limit,
  };

const incidentQuery = (q?: IncidentQuery): Query | undefined =>
  q && { q: q.q, state: q.state, cursor: q.cursor, limit: q.limit };

const auditQuery = (q?: AuditQuery): Query | undefined =>
  q && { via: q.via, cursor: q.cursor, limit: q.limit };

export function createHttpApi({ baseUrl }: HttpApiOptions): UpcauseApi {
  const t = createTransport(baseUrl);

  let version = 0;
  const listeners = new Set<() => void>();
  const bump = (): void => {
    version += 1;
    for (const listener of listeners) listener();
  };

  /** Every write bumps the version so the store refetches; reads never do. */
  const mutate = async <T>(run: Promise<Result<T>>): Promise<Result<T>> => {
    const result = await run;
    if (result.ok) bump();
    return result;
  };

  const monitors: MonitorRepository = {
    async list(q) {
      const r = await t.get<PageDto<MonitorDto>>(EP.monitors, monitorQuery(q));
      return r.ok ? ok(decodePage(r.data, decodeMonitor)) : r;
    },
    async get(id) {
      const r = await t.get<MonitorDto>(EP.monitor(id));
      return r.ok ? ok(decodeMonitor(r.data)) : r;
    },
    async create(input) {
      const r = await mutate(t.post<MonitorDto>(EP.monitors, input));
      return r.ok ? ok(decodeMonitor(r.data)) : r;
    },
    async update(id, input) {
      // `target` is absent from MonitorPatch by construction; the server force-restores it anyway.
      const r = await mutate(t.patch<MonitorDto>(EP.monitor(id), input));
      return r.ok ? ok(decodeMonitor(r.data)) : r;
    },
    remove: (id) => mutate(t.del<void>(EP.monitor(id))),
    async pause(id, paused) {
      const r = await mutate(t.patch<MonitorDto>(EP.monitor(id), { paused }));
      return r.ok ? ok(decodeMonitor(r.data)) : r;
    },
    probe: (input) => t.post<ProbeOutcomeDto>(EP.monitorProbe, input),
    checks: (q) =>
      t.get<CheckDto[]>(EP.monitorChecks(q.monitor), { count: q.count, region: q.region }),
    beats: (id, count) => t.get<BeatDto[]>(EP.monitorBeats(id), { count }),
    chart: (q) =>
      t.get<ChartSeriesDto>(EP.monitorChart(q.monitor), { range: q.range, region: q.region }),
    async uptime(q) {
      const r = await t.get<{ uptime: number | null }>(EP.monitorUptime(q.monitor), {
        days: q.days,
      });
      return r.ok ? ok(r.data.uptime) : r;
    },
    dayBars: (ids) => t.get<DayBarDto[]>(EP.dayBars, { ids: ids.join(",") }),
    sites: () => t.get<SitesSnapshot>(EP.sites),
    async rotateCheckin(id) {
      const r = await mutate(t.post<MonitorDto>(EP.monitorRotateCheckin(id)));
      return r.ok ? ok(decodeMonitor(r.data)) : r;
    },
  };

  const incidents: IncidentRepository = {
    async list(q) {
      const r = await t.get<PageDto<IncidentDto>>(EP.incidents, incidentQuery(q));
      return r.ok ? ok(decodePage(r.data, same)) : r;
    },
    async get(id) {
      const r = await t.get<IncidentDetailDto>(EP.incident(id));
      return r.ok ? ok(decodeIncidentDetail(r.data)) : r;
    },
    acknowledge: (id, via) => mutate(t.post<IncidentDto[]>(EP.incidentAcknowledge(id), { via })),
    acknowledgeAll: () => mutate(t.post<number>(EP.incidentsAcknowledgeAll)),
    async addNote(id, text) {
      const r = await mutate(t.post<IncidentDto>(EP.incidentNotes(id), { text }));
      return r.ok ? ok(same(r.data)) : r;
    },
    resolveAll: () => mutate(t.post<IncidentDto[]>(EP.incidentsResolveAll)),
    ledger: (group) => t.get<NotificationDto[]>(EP.incidentLedger, { group }),
    evidence: (id) => t.get<CheckDto[]>(EP.incidentEvidence(id)),
  };

  const groups: GroupRepository = {
    list: () => t.get<GroupDto[]>(EP.groups),
    create: (input) => mutate(t.post<GroupDto>(EP.groups, input)),
    remove: (id) => mutate(t.del<void>(EP.group(id))),
  };

  const oncall: OncallRepository = {
    schedules: () => t.get<ScheduleDto[]>(EP.schedules),
    putSchedule: (i) => mutate(t.put<ScheduleDto>(EP.schedules, i)),
    deleteSchedule: (id) => mutate(t.del<void>(EP.schedule(id))),
    addOverride: (sid, o) => mutate(t.post<ScheduleDto>(EP.scheduleOverrides(sid), o)),
    deleteOverride: (sid, oid) => mutate(t.del<ScheduleDto>(EP.scheduleOverride(sid, oid))),
    async shiftAt(sid, at) {
      // Resolved against the VIEWER's zone server-side; `at` is already absolute (51 §7.1).
      return orNull(await t.get<ShiftDto>(EP.scheduleShift(sid), { at }));
    },
    policies: () => t.get<PolicyDto[]>(EP.policies),
    putPolicy: (i) => mutate(t.put<PolicyDto[]>(EP.policies, i)),
    deletePolicy: (id) => mutate(t.del<void>(EP.policy(id))),
    contacts: () => t.get<ContactMethodDto[]>(EP.contacts),
    addContact: (c) => mutate(t.post<ContactMethodDto>(EP.contacts, c)),
    sendCode: (contactId) => t.post<VerificationCodeSentDto>(EP.contactCode(contactId)),
    verifyContact: (contactId, code) =>
      mutate(t.post<ContactMethodDto>(EP.contactVerify(contactId), { code })),
    deleteContact: (id) => mutate(t.del<void>(EP.contact(id))),
  };

  const integrations: IntegrationRepository = {
    list: () => t.get<IntegrationDto[]>(EP.integrations),
    create: (i) => mutate(t.post<IntegrationDto>(EP.integrations, i)),
    test: (id) => t.post<IntegrationTest>(EP.integrationTest(id)),
    remove: (id) => mutate(t.del<void>(EP.integration(id))),
  };

  const maintenance: MaintenanceRepository = {
    list: () => t.get<WindowOccurrenceDto[]>(EP.windows),
    create: (i) => mutate(t.post<WindowOccurrenceDto>(EP.windows, i)),
    remove: (id) => mutate(t.del<void>(EP.window(id))),
  };

  const statusPages: StatusPageRepository = {
    pages: () => t.get<StatusPageDto[]>(EP.statusPages),
    upsertPage: (i) => mutate(t.put<StatusPageDto>(EP.statusPages, i)),
    deletePage: (id) => mutate(t.del<void>(EP.statusPage(id))),
    postUpdate: (pid, i) => mutate(t.post<StatusPageDto>(EP.statusPageUpdates(pid), i)),
    addDomain: (pid, i) => mutate(t.post<StatusPageDto>(EP.statusPageDomains(pid), i)),
    deleteDomain: (pid, did) => mutate(t.del<StatusPageDto>(EP.statusPageDomain(pid, did))),
    verifyDomain: (pid, did) => mutate(t.post<StatusPageDto>(EP.statusPageDomainVerify(pid, did))),
    // The answer is the same whether or not the address was already on the list (54 §12.1).
    subscribe: (slug, email) => t.post<void>(EP.publicSubscribe(slug), { email }),
    async publicPage(slug) {
      return orNull(await t.get<PublicStatusSnapshotDto>(EP.publicStatus(slug)));
    },
  };

  const ack: AckRepository = {
    // GET-safe: mail scanners open these links, so reading one must never acknowledge.
    async snapshot(id) {
      return orNull(await t.get<AckSnapshotDto>(EP.publicAck(id)));
    },
  };

  const insights: InsightsRepository = {
    overview: (q) => t.get<InsightsOverviewDto>(EP.insightsOverview, { from: q.from, to: q.to }),
    trends: () => t.get<WeekStatDto[]>(EP.insightsTrends),
    regions: () => t.get<RegionStatDto[]>(EP.insightsRegions),
  };

  const reports: ReportRepository = {
    list: () => t.get<ReportDto[]>(EP.reports),
    create: (i) => mutate(t.post<ReportDto>(EP.reports, i)),
    remove: (id) => mutate(t.del<void>(EP.report(id))),
    preview: (id) => t.get<ReportPreviewDto>(EP.reportPreview(id)),
  };

  const team: TeamRepository = {
    members: () => t.get<TeamMemberDto[]>(EP.members),
    invite: (i) => mutate(t.post<void>(EP.invites, i)),
    setRole: (id, role) => mutate(t.patch<TeamMemberDto[]>(EP.member(id), { role })),
    removeMember: (id) => mutate(t.del<void>(EP.member(id))),
    setAssistant: (enabled) => mutate(t.patch<TeamDto>(EP.team, { assistant: enabled })),
    signOutEverywhere: () => mutate(t.post<void>(EP.sessionsRevokeAll)),
  };

  const keys: ApiKeyRepository = {
    list: () => t.get<ApiKeyDto[]>(EP.apiKeys),
    create: (i) => mutate(t.post<ApiKeyCreatedDto>(EP.apiKeys, i)),
    revoke: (id) => mutate(t.del<void>(EP.apiKey(id))),
  };

  const sso: SsoRepository = {
    async get() {
      return orNull(await t.get<SsoConnectionDto>(EP.ssoConnections));
    },
    // `client_secret` goes up with the body and is never echoed back (55 §C.5.3).
    put: (i) => mutate(t.put<SsoConnectionDto>(EP.ssoConnections, i)),
    domains: () => t.get<SsoDomain[]>(EP.ssoDomains),
    addDomain: (domain) => mutate(t.post<SsoDomain>(EP.ssoDomains, { domain })),
    checkDomain: (domain) => mutate(t.post<SsoDomain>(EP.ssoDomainCheck(domain))),
    removeDomain: (domain) => mutate(t.del<void>(EP.ssoDomain(domain))),
  };

  const audit: AuditRepository = {
    async list(q) {
      const r = await t.get<PageDto<AuditEntryDto>>(EP.audit, auditQuery(q));
      return r.ok ? ok(decodePage(r.data, same)) : r;
    },
  };

  const plan: PlanRepository = {
    current: () => t.get<PlanSnapshotDto>(EP.plan),
    setPlan: (id) => mutate(t.patch<PlanSnapshotDto>(EP.plan, { plan: id })),
  };

  const billing: BillingRepository = {
    snapshot: () => t.get<BillingSnapshot>(EP.billing),
    subscription: async () => {
      const r = await t.get<BillingSnapshot>(EP.billing);
      return r.ok ? ok(r.data.subscription) : r;
    },
    invoices: () => t.get<readonly Invoice[]>(EP.billingInvoices),
    checkout: (input) => mutate(t.post<Subscription>(EP.billingCheckout, input)),
    downgrade: (input) => mutate(t.post(EP.billingDowngrade, input)),
    payNow: () => mutate(t.post<Subscription>(EP.billingPay)),
  };

  const assistant: AssistantRepository = {
    ask: (text) => mutate(t.post<AssistantAnswerDto>(EP.assistantMessages, { text })),
    confirm: (planId) => mutate(t.post<AssistantRunDto>(EP.assistantPlanConfirm(planId))),
  };

  const session: SessionRepository = {
    me: () => t.get<SessionDto>(EP.me),
    team: () => t.get<TeamDto>(EP.team),
    signOut: () => mutate(t.post<void>(EP.logout)),
  };

  /** A no-op, not an error: `capabilities.canBreakThings` is false, so no view calls these. */
  const demo: DemoRepository = {
    breakMonitors: async () => ok(undefined),
    fixAll: async () => ok({ resolved: 0 }),
    candidates: async () => ok({ one: null, group: null, slow: null }),
    storm: async () => ok(0),
    exhaustPaid: async () => ok(undefined),
    payFail: async () => ok("free"),
    reset: async () => ok(undefined),
  };

  return {
    capabilities: { kind: "http", canBreakThings: false, realtime: false },
    monitors,
    incidents,
    groups,
    oncall,
    integrations,
    maintenance,
    statusPages,
    ack,
    insights,
    reports,
    team,
    keys,
    sso,
    audit,
    plan,
    billing,
    assistant,
    session,
    demo,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getVersion: () => version,
  };
}
