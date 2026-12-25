import type { ReactElement } from "react";
import type { DayBar } from "@/lib/api/contracts/check";
import type { Ms } from "@/lib/clock";
import { pct } from "@/lib/format/number";
import { dt } from "@/lib/format/time";
import { UptimeBars, type UptimeDay } from "./UptimeBars";

export interface DayBarsProps {
  /** 90 days, oldest → newest, straight from `api.checks.dayBars()`. */
  readonly bars: readonly DayBar[];
  readonly label: string;
  /** The clock's zone, so the tooltip's calendar day is the same on the server and the client. */
  readonly timeZone: string;
  readonly className?: string;
}

/** 51 §7.12 — `u >= 99.95` → ok, `u >= 99` → part, below → bad, `null` → no class. */
export const dayClass = (uptime: number | null): UptimeDay =>
  uptime == null ? "" : uptime >= 99.95 ? "ok" : uptime >= 99 ? "part" : "bad";

/**
 * The title's date is `toLocaleDateString(…, { day: "numeric", month: "short" })` → `"3 Dec"`.
 * `lib/format` has no day-and-month-only formatter and is not ours to extend, so this takes the
 * head of `dt()`'s `"3 Dec, 14:02"` rather than opening a second, differently-pinned `Intl`.
 */
const dayMonth = (at: Ms, timeZone: string): string => dt(at, timeZone).split(",")[0] ?? "";

/** 51 §7.12 — `dayBars(ms)`, as elements. The thresholds and the title strings live here. */
export function DayBars({ bars, label, timeZone, className }: DayBarsProps): ReactElement {
  return (
    <UptimeBars
      className={className}
      label={label}
      days={bars.map((b) => dayClass(b.uptime))}
      titles={bars.map(
        (b) => `${dayMonth(b.from, timeZone)}: ${b.uptime == null ? "no data" : pct(b.uptime)}`,
      )}
    />
  );
}
