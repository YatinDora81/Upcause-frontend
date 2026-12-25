/**
 * §5.3 — the WIRE shapes.
 *
 * The domain keeps `Infinity` (the engine's arithmetic relies on it). The wire never carries it:
 * JSON, the RSC payload and `use cache` all destroy it, and `null` is the only representation
 * that survives every boundary. Everything crossing Server→Client or a `use cache` scope is a
 * `*Dto`; everything the engine computes on is a domain type; `codecs.ts` is the only border.
 *
 * A `*Dto` that is a plain alias is JSON-identical to its domain type by construction — it is
 * declared anyway so `createHttpApi` names a wire type at every parse site and a future field
 * that is *not* JSON-safe has one obvious place to diverge.
 */

import type { Beat, ChartSeries, Check, DayBar, ProbeOutcome } from "./check";
import type { Incident, IncidentDetail } from "./incident";
import type { AuditEntry } from "./audit";
import type { Group, Monitor } from "./monitor";
import type { Integration } from "./integration";
import type { MaintenanceWindow, WindowOccurrence } from "./maintenance";
import type { Notification } from "./notification";
import type { Policy } from "./policy";
import type { Schedule, Shift } from "./schedule";
import type { StatusPage, Update } from "./status-page";
import type {
  ApiKey,
  ApiKeyCreated,
  ContactMethod,
  Session,
  SsoConnection,
  Team,
  TeamMember,
  VerificationCodeSent,
} from "./team";
import type { Report, ReportPreview } from "./report";
import type { InsightsOverview, RegionStat, WeekStat } from "./report";
import type { AssistantAnswer, AssistantRun } from "./assistant";
import type { PlanSnapshot } from "./plan";
import type { ComponentState, Severity, UpdateState } from "./scalars";

/** `to: null` is an outage that is still open. */
export interface OutageDto {
  from: number;
  to: number | null;
  cause: string;
  sev: Severity;
  live?: boolean;
}

export interface MonitorDto extends Omit<Monitor, "outages"> {
  outages: OutageDto[];
}

export interface IncidentDetailDto extends Omit<IncidentDetail, "monitor"> {
  monitor: MonitorDto;
}

export interface PageDto<T> {
  items: T[];
  cursor: string | null;
  total: number;
}

/* ── JSON-identical ─────────────────────────────────────────────────────────── */

export type CheckDto = Check;
export type BeatDto = Beat;
export type DayBarDto = DayBar;
export type ChartSeriesDto = ChartSeries;
export type ProbeOutcomeDto = ProbeOutcome;
export type IncidentDto = Incident;
export type NotificationDto = Notification;
export type GroupDto = Group;
export type PolicyDto = Policy;
export type ScheduleDto = Schedule;
export type ShiftDto = Shift;
export type ContactMethodDto = ContactMethod;
export type VerificationCodeSentDto = VerificationCodeSent;
export type IntegrationDto = Integration;
export type MaintenanceWindowDto = MaintenanceWindow;
export type WindowOccurrenceDto = WindowOccurrence;
export type StatusPageDto = StatusPage;
export type UpdateDto = Update;
export type TeamMemberDto = TeamMember;
export type TeamDto = Team;
export type SessionDto = Session;
export type ApiKeyDto = ApiKey;
export type ApiKeyCreatedDto = ApiKeyCreated;
export type SsoConnectionDto = SsoConnection;
export type AuditEntryDto = AuditEntry;
export type ReportDto = Report;
export type ReportPreviewDto = ReportPreview;
export type InsightsOverviewDto = InsightsOverview;
export type WeekStatDto = WeekStat;
export type RegionStatDto = RegionStat;
export type AssistantAnswerDto = AssistantAnswer;
export type AssistantRunDto = AssistantRun;
export type PlanSnapshotDto = PlanSnapshot;

/* ── The two public, server-readable, cacheable snapshots ───────────────────── */

export interface PublicComponentDto {
  name: string;
  /** Maintenance beats down beats degraded beats up (54 §12.2). */
  state: ComponentState;
  /** Over the last 90 days. null renders `"—"`. */
  uptime: number | null;
  /** Exactly 90 entries, oldest → newest. */
  days: DayBarDto[];
}

export interface PublicUpdateDto {
  id: string;
  state: UpdateState;
  title: string;
  body: string;
  at: number;
}

export interface PublicIncidentDto {
  id: string;
  name: string;
  started: number;
  /** null while still open — the line ends `", ongoing"`. */
  resolved: number | null;
}

export interface PublicStatusSnapshotDto {
  slug: string;
  title: string;
  /** false → the draft banner shows above the status banner. */
  published: boolean;
  /** Banner precedence: down, then degraded, then maintenance, then up. */
  banner: ComponentState;
  components: PublicComponentDto[];
  /** Newest first. */
  updates: PublicUpdateDto[];
  /** Critical, not quiet, last 90 days, on any monitor shown on the page. No cap. */
  incidents: PublicIncidentDto[];
  /** What "Updated HH:MM:SS" prints. Resolved by the server, never by the browser. */
  generated_at: number;
}

/**
 * `/ack/[id]`. A GET-safe read with ZERO side effects: mail scanners open links, so only the
 * button acknowledges.
 */
export interface AckSnapshotDto {
  id: string;
  /** The monitor's name, denormalised onto the incident. */
  name: string;
  cause: string;
  /** Already acknowledged or already resolved — the page says "Acknowledged." */
  settled: boolean;
}
