/** 51 §4.4 — the incident, and everything the detail view reads with it. */

import type { Monitor } from "./monitor";
import type { Notification } from "./notification";
import type { Policy, PolicyStep } from "./policy";
import type { CauseCode, IncidentState, Ms, RegionId, Severity, ViaCode } from "./scalars";

export interface Incident {
  id: string;
  /** `Monitor["id"]`. May point at a deleted monitor. */
  monitor: string;
  /** Denormalised monitor name, written when the incident opens. */
  name: string;
  cause: CauseCode;
  severity: Severity;
  /** Per-region confirmation votes. `{}` for warnings; `"ok"` is a region that disagreed. */
  votes: Partial<Record<RegionId, CauseCode | "ok">>;
  /** Alert-group id. */
  group: string;
  /** true for the incident that owns its group's notification ledger. */
  lead: boolean;
  /** `Policy["id"]`, or the leader's policy for a follower. */
  policy: string;

  started: Ms;
  detected: Ms;
  /** When step 0 fired. */
  paged?: Ms;
  acked?: Ms;
  /** `TeamMember["id"]`, or null when acknowledged from Slack (no identified human). */
  ack_by?: string | null;
  ack_via?: ViaCode;
  resolved?: Ms;
  /** Resolved by a pause or a delete, so it is left out of the insights counts. */
  quiet?: boolean;
  /** Created live by the demo engine. */
  live?: boolean;
  /** In the storm digest: five alerts already went out, so this one paged nobody on its own. */
  storm?: boolean;
  /** Paid-channel allowance was exhausted when the incident opened. */
  nopaid?: boolean;
  notes?: readonly IncidentNote[];

  /** `m.group || m.id` — the 5-minute alert-group join key. */
  gkey?: string;
  gopened?: Ms;

  /** Escalation cursor, 0-based. The UI prints `step + 1`. */
  step?: number;
  stepAt?: Ms;
}

export interface IncidentNote {
  readonly t: Ms;
  readonly who: string;
  readonly text: string;
}

export interface IncidentDetail {
  incident: Incident;
  /**
   * The stand-in record (`gone: true`) when the monitor was deleted. Complete rather than
   * partial, so no view has to guard a missing field (51 §6 note on `imon()`).
   */
  monitor: Monitor;
  /** Every incident sharing `incident.group`, this one included. */
  siblings: Incident[];
  /** `siblings.find(lead) || incident`. */
  lead: Incident;
  /** The leader's policy, through `policyOf()`. */
  policy: Policy;
  /** `stepsFor(policy, incident.severity)`. */
  steps: PolicyStep[];
  /** The group's ledger, oldest first. */
  ledger: Notification[];
  /** `resolved ? "resolved" : acked ? "acknowledged" : "open"` — derived, never stored. */
  state: IncidentState;
}
