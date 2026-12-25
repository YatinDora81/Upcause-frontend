/**
 * 55 §A — the arithmetic the Insights view still owns.
 *
 * Everything the source computes inside `insOverview` / `insTrends` / `insMap` is already behind
 * the seam: `api.insights.overview()` (the two windows, the per-group health and the upper
 * median's siblings), `api.insights.trends()` (twelve weeks, the UPPER median) and
 * `api.insights.regions()` (eligibility, pass rate, the derived p95). What is left here is the
 * view's own half: which window to ask for, and how three view-only values are rendered.
 */

import type { Ms } from "@/lib/clock";
import type { InsightsQuery } from "@/lib/api/contracts";
import type { Tone } from "@/lib/constants/tone";
import { DAY, dur, two } from "@/lib/format/time";

/**
 * 55 §A.2.1 — `per(t - d * DAY, t)`. Half-open `[from, to)`; the repository derives the
 * comparison window from the same length, so the view never computes `t - 2 * d * DAY` itself.
 */
export const insightsWindow = (days: number, now: Ms): InsightsQuery => ({
  from: now - days * DAY,
  to: now,
});

/** 55 §A.3.1 — `show(v)`. The dash is U+2014, as in the source. */
export const showDur = (value: number | null): string => (value == null ? "—" : dur(value));

/**
 * 55 §A.4.2 — the marker/dot tone band. `""` when no monitor probes from the region **or** the
 * pass rate is 99.5 % and up; `warn` from 90 %; `bad` below it. Not part of `RegionStat`,
 * because it is a paint decision rather than a measurement.
 */
export const regionTone = (passing: number | null): Tone =>
  passing == null || passing >= 99.5 ? "" : passing >= 90 ? "warn" : "bad";

/** 55 §A.5.1 — `send_at` is minutes from local midnight, printed zero-padded as `HH:MM`. */
export const sendAtLabel = (sendAt: number): string =>
  `${two(Math.floor(sendAt / 60))}:${two(sendAt % 60)}`;

/** 55 §A.5.5 — `"09:00"` → `540`. A missing or non-numeric half counts as zero, as in the source. */
export const parseSendAt = (value: string): number => {
  const hm = value.split(":").map(Number);
  return (hm[0] || 0) * 60 + (hm[1] || 0);
};

/**
 * 55 §A.5.5 — the recipients field is comma-separated. Trimming and dropping blanks happens
 * here **and** in the repository; the count and the regex do not, so the "1 to 20 email
 * addresses." message has exactly one author.
 */
export const splitRecipients = (value: string): string[] =>
  value
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
