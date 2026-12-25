export type Tone = "ok" | "bad" | "warn" | "";

/** 52 §1.2, verbatim. Unknown status → `""` (no tone class). */
export const TONE = {
  up: "ok",
  resolved: "ok",
  live: "ok",
  verified: "ok",
  active: "ok",
  down: "bad",
  open: "bad",
  critical: "bad",
  degraded: "warn",
  suspect: "warn",
  acknowledged: "warn",
  warning: "warn",
} as const satisfies Record<string, Exclude<Tone, "">>;

export type ToneStatus = keyof typeof TONE;

export const toneOf = (status: string): Tone =>
  Object.hasOwn(TONE, status) ? TONE[status as ToneStatus] : "";
