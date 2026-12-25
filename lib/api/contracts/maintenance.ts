/** 51 §4.9, §7.14 — planned work, without the pages. */

import type { MaintenanceRepeat, MaintenanceScope, MaintenanceState, Ms } from "./scalars";

export interface MaintenanceWindow {
  id: string;
  scope: MaintenanceScope;
  /** "" for `all`, else a `Group["id"]`, a `Monitor["id"]`, or a tag. */
  sid: string;
  from: Ms;
  to: Ms;
  repeat: MaintenanceRepeat;
  tz: string;
  note: string;
}

/**
 * `winNow()` — the occurrence that is running or comes next. A repeating window is advanced by
 * a flat step (`monthly` is 30 days, deliberately, not a calendar month).
 */
export interface WindowOccurrence extends MaintenanceWindow {
  state: MaintenanceState;
}

export interface MaintenanceInput {
  scope: MaintenanceScope;
  sid: string;
  from: Ms;
  to: Ms;
  repeat: MaintenanceRepeat;
  tz: string;
  note: string;
}
