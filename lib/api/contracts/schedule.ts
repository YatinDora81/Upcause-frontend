/** 51 §4.7 — the rotation. Who is on call is computed, never stored. */

import type { Ms } from "./scalars";

export interface Override {
  id: string;
  /** `TeamMember["id"]`. */
  user: string;
  from: Ms;
  to: Ms;
}

export interface Schedule {
  id: string;
  name: string;
  /** IANA timezone. Display metadata only: `rota()` resolves in the VIEWER's zone (51 §7.1). */
  tz: string;
  /** `YYYY-MM-DD`, parsed as local midnight. */
  start: string;
  /** Handoff time in MINUTES from local midnight. 540 = 09:00. */
  handoff: number;
  /** Rotation length in days. */
  days: number;
  /** User ids, in rotation order. */
  members: string[];
  overrides: Override[];
}

/** The return of `rota()` / `shiftAt()` — computed, never stored. */
export interface Shift {
  user: string;
  from: Ms;
  to: Ms;
  /** Present and true only when the shift came from an override. */
  override?: true;
}

/** `PUT /v1/schedules`; absent `id` creates. */
export interface ScheduleInput {
  id?: string;
  name: string;
  tz: string;
  start: string;
  handoff: number;
  days: number;
  members: string[];
}

export interface OverrideInput {
  user: string;
  from: Ms;
  to: Ms;
}
