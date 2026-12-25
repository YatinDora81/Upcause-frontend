import type { ReactElement } from "react";
import { Stat, StatGrid } from "@/features/console/kit";
import type { Shift, TeamMember } from "@/lib/api/contracts";
import { dayS, hms } from "@/lib/format/time";
import { ONCALL_COPY, forDays, fromLabel, personName, untilText } from "./oncall.copy";

export interface NextShiftProps {
  /** `shiftAt(sc, now())` — `null` once the rotation has not started. */
  readonly current: Shift | null;
  /** The upcoming shifts. 54 §10.2 computes four and renders the first three. */
  readonly next: readonly Shift[];
  readonly days: number;
  readonly users: readonly TeamMember[];
  readonly timeZone: string;
}

/**
 * 54 §10.2 — the `.stats` row of a schedule card: who is on call now, then up to three
 * handovers. Every shift is computed behind the seam; this component only words it.
 */
export function NextShift({ current, next, days, users, timeZone }: NextShiftProps): ReactElement {
  return (
    <StatGrid>
      <Stat
        label={ONCALL_COPY.schedules.onCallNow}
        value={current ? personName(current.user, users) : ONCALL_COPY.schedules.nobody}
        note={
          current
            ? untilText(
                dayS(current.to, timeZone),
                hms(current.to, timeZone).slice(0, 5),
                current.override === true,
              )
            : ONCALL_COPY.schedules.notStarted
        }
      />
      {/* The fourth shift is computed and discarded (54 §10.2). */}
      {next.slice(0, 3).map((s) => (
        <Stat
          key={s.from}
          label={fromLabel(dayS(s.from, timeZone))}
          value={personName(s.user, users)}
          note={forDays(days)}
        />
      ))}
    </StatGrid>
  );
}
