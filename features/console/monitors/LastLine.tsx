import type { Beat, Check, Monitor } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { num } from "@/lib/format/number";
import { errWord } from "@/lib/format/text";
import { ago } from "@/lib/format/time";
import { LAST_LINE } from "./monitors.copy";

export interface LastLineInput {
  readonly monitor: Monitor;
  /** The newest check, i.e. `checksOf(m, 1)[0]`. Absent for cron and for a paused monitor. */
  readonly check?: Check | undefined;
  /** The newest beat, i.e. `beats(m, 1)[0]`. Cron only. */
  readonly beat?: Beat | undefined;
  readonly now: Ms;
}

/**
 * 53 §3.2 — `lastLine(m)`, the "Last result" cell. Plain text in every branch, which is why
 * the column renders it as a string rather than as markup.
 *
 * `c.total.toLocaleString()` goes through `num()`: the source's bare call is locale-dependent
 * and would differ between the server render and the browser (§7.3).
 */
export function lastLine({ monitor, check, beat, now }: LastLineInput): string {
  if (monitor.paused) return LAST_LINE.paused;

  if (monitor.type === "cron") {
    return beat === undefined || beat.none
      ? LAST_LINE.noCheckin
      : LAST_LINE.checkedIn(ago(beat.at, now));
  }

  if (monitor.type === "ssl" || monitor.type === "domain") {
    return LAST_LINE.daysLeft(monitor.spec.expiry_days ?? 0);
  }

  if (monitor.type === "perf") {
    return LAST_LINE.largestPaint(((monitor.spec.perf?.lcp_ms ?? 0) / 1000).toFixed(1));
  }

  if (check === undefined) return LAST_LINE.noCheck;
  return check.ok ? LAST_LINE.ms(num(check.total)) : errWord(check);
}
