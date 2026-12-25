/** 51 §4.6 — the escalation policy, its steps and their targets. */

import type { PersonalChannel, TargetKind } from "./scalars";

export interface TargetGroup {
  kind: TargetKind;
  /** `Integration["id"]` | `Schedule["id"]` | `TeamMember["id"]`. */
  id: string;
  /** Only meaningful for `schedule` and `user`. Absent or empty ⇒ `["push", "email"]`. */
  channels?: PersonalChannel[];
}

export interface PolicyStep {
  /** Seconds to wait BEFORE the next step runs. 0 on the first step, 300 thereafter. */
  wait: number;
  /** Present, and only ever `"warning"`, on warning-route steps. */
  sev?: "warning";
  targets: TargetGroup[];
}

export interface Policy {
  id: string;
  name: string;
  /** Exactly one policy is the default; an existing default is sticky (54 §10.3). */
  default: boolean;
  /** How many times the whole route repeats. 0 = never. */
  repeat: number;
  steps: PolicyStep[];
}

/** `PUT /v1/policies` takes one whole document; absent `id` creates. */
export interface PolicyInput {
  id?: string;
  name: string;
  default: boolean;
  repeat: number;
  steps: PolicyStep[];
}
