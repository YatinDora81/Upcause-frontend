/** 51 §4.12 — one ledger row per group, step, address and channel, written BEFORE the send. */

import type {
  ChannelId,
  Ms,
  NotificationKind,
  NotificationStatus,
  ProviderId,
  SkipReason,
} from "./scalars";

/** The resolved target `targetsFor()` produces; spread into a `Notification`. */
export interface ResolvedTarget {
  user?: string;
  contact?: string;
  integration?: string;
  channel: ChannelId;
  /** Masked: `"p…@example.com"`, `"…0142"`, or the contact label / integration name. */
  hint: string;
}

export interface Notification extends ResolvedTarget {
  id: string;
  /** `Incident["group"]` — the alert group this row belongs to. */
  grp: string;
  kind: NotificationKind;
  /** 0 for warnings and for every recovery row; otherwise escalation step index + 1. */
  step: number;
  /** "" when skipped, otherwise `PROVIDER[channel]`. */
  provider: ProviderId | "";
  status: NotificationStatus;
  reason: SkipReason;
  /** When the row was written. */
  at: Ms;
  /** 0 when skipped. */
  sent_at: Ms;
}
