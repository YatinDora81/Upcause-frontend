import type { ReactElement } from "react";
import { Stat, StatGrid } from "@/features/console/kit";
import type { Incident } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { DAY, dur } from "@/lib/format/time";
import { LIST } from "./incidents.copy";

export interface IncidentsStatsProps {
  readonly incidents: readonly Incident[];
  readonly now: Ms;
}

/** 53 §7.3 — four tiles, in order. */
export function IncidentsStats({ incidents, now }: IncidentsStatsProps): ReactElement {
  const open = incidents.filter((i) => !i.resolved);
  const wait = open.filter((i) => !i.acked).length;
  const month = incidents.filter((i) => !i.quiet && i.started > now - 30 * DAY);
  const acks = month.flatMap((i) => (i.acked ? [i.acked - i.detected] : [])).sort((a, b) => a - b);

  // 53 §7.3 — the upper middle element, not the mean of the two middles.
  const median = acks[Math.floor(acks.length / 2)];

  return (
    <StatGrid>
      <Stat
        label={LIST.statWaiting}
        value={wait}
        note={LIST.statWaitingNote}
        tone={wait ? "bad" : ""}
      />
      <Stat label={LIST.statAcked} value={open.length - wait} note={LIST.statAckedNote} />
      <Stat
        label={LIST.statMonth}
        value={month.length}
        note={LIST.statMonthNote(month.filter((i) => i.severity === "critical").length)}
      />
      <Stat
        label={LIST.statMedian}
        value={median === undefined ? LIST.noMedian : dur(median)}
        note={LIST.statMedianNote}
      />
    </StatGrid>
  );
}
