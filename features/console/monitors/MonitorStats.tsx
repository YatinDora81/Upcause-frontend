import type { ReactElement } from "react";
import { Stat, StatGrid } from "@/features/console/kit";
import { pct } from "@/lib/format/number";
import { DETAIL } from "./monitors.copy";

export interface MonitorStatsProps {
  /** `[1, 7, 30, 90]`, each already read from `monitors.uptime()`. Three decimals, as §6.4. */
  readonly uptimes: readonly (readonly [days: number, uptime: number | null])[];
}

/** 53 §6.4 — the four uptime tiles above the two-column body. */
export function MonitorStats({ uptimes }: MonitorStatsProps): ReactElement {
  return (
    <StatGrid>
      {uptimes.map(([days, uptime]) => (
        <Stat
          key={days}
          label={DETAIL.uptimeDay(days)}
          value={pct(uptime, 3)}
          note={DETAIL.uptimeNote}
        />
      ))}
    </StatGrid>
  );
}
