/**
 * Every closed value set in the domain, as a string-literal union (51 §4.1).
 *
 * Unions that already exist as `keyof typeof <frozen word map>` in `lib/constants/**` are
 * re-exported here rather than restated, so the words and the types cannot drift apart.
 * Nothing in `contracts/**` imports a value — the contracts are transport-free and type-only.
 */

import type { CauseCode as NamedCause } from "@/lib/constants/domain";
import type { ViaCode as Via } from "@/lib/constants/roles";

export type { Ms } from "@/lib/clock";
export type { RegionId, MonitorType, PlanId } from "@/lib/constants/domain";
export type { ChannelId, IntegrationKind } from "@/lib/constants/channels";
export type { Role, ViaCode } from "@/lib/constants/roles";

/**
 * The nineteen causes `CAUSE` names. 51 §4.1 calls this set `KnownCause`;
 * `lib/constants/domain.ts` calls the same set `CauseCode`. See `deviations.md` 2026-12-25 §14 —
 * the domain-wide `CauseCode` below is the wider union, because the data carries `http_404`.
 */
export type KnownCause = NamedCause;

/** Open-ended: `http_404`, `http_502`, … `causeWords()` renders these from the number. */
export type HttpCause = `http_${number}`;

export type CauseCode = KnownCause | HttpCause;

/** The six types `breakMonitors` accepts. */
export type LightType = "http" | "keyword" | "tcp" | "icmp" | "ssl" | "dns";
/** The two types that carry an HTTP status code. */
export type WebType = "http" | "keyword";

export type MonitorStatus = "up" | "down" | "degraded" | "suspect" | "pending";
/** `mstat()` adds the sixth, derived value; `paused` is never stored in `status`. */
export type DisplayStatus = MonitorStatus | "paused";

/**
 * 53 §4.3 — the Monitors status filter. Wider than `DisplayStatus`: `"problem"` is the union of
 * down, degraded and suspect, and `"all"` is the default. Declared here rather than in the slice
 * so `UiState.ms` can hold it and the filter survives navigation, as it does in the reference.
 */
export type MonitorStatusFilter = "all" | "problem" | DisplayStatus;
export type ManagedBy = "console" | "code";

export type Severity = "critical" | "warning";
/** `istate()` — derived from `acked` / `resolved`, never stored. */
export type IncidentState = "open" | "acknowledged" | "resolved";

/** The subset a *person* can be targeted on, in picker order. */
export type PersonalChannel = "push" | "email" | "telegram" | "sms" | "whatsapp" | "call";
export type PaidChannel = "sms" | "whatsapp" | "call";
export type ProviderId = "smtp1" | "fcm" | "slack" | "discord" | "telegram" | "webhook" | "twilio1";
export type ContactKind = "phone" | "push" | "telegram";

/** `db.audit` also carries `via: "code"`, which is not a key of `VIA`. */
export type AuditVia = Via | "code";

export type RangeKey = "6h" | "24h" | "7d" | "30d";

/** `"test"` is the pinned first check `addMonitor()` writes (53 §5.4). */
export type CheckKind = "scheduled" | "confirm" | "test";

export type TargetKind = "integration" | "schedule" | "user";

export type MaintenanceScope = "all" | "group" | "monitor" | "tag";
/** The form writes `"none"`; seed data writes `""`. Both mean "one-off" (54 §11.2). */
export type MaintenanceRepeat = "" | "none" | "daily" | "weekly" | "monthly";
export type MaintenanceState = "ended" | "active" | "upcoming";

export type DomainState = "live" | "pending" | "failed";
export type UpdateState = "investigating" | "identified" | "monitoring" | "resolved";
/** Public status page component state. Maintenance beats down beats degraded (54 §12.2). */
export type ComponentState = "up" | "degraded" | "down" | "maintenance";

export type ApiScope = "read" | "write" | "admin";
export type ReportCadence = "weekly" | "monthly";

export type NotificationKind = "down" | "up";
export type NotificationStatus = "sent" | "skipped";
/** `""` when sent; `"plan"` when the plan has no paid channels; `"quota"` at the monthly cap. */
export type SkipReason = "" | "plan" | "quota";
