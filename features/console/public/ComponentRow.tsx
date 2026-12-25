import type { ReactElement } from "react";
import type { DayBarDto } from "@/lib/api/contracts/wire";
import type { ComponentState } from "@/lib/api/contracts/scalars";
import { DayBars } from "@/features/console/kit";
import { toneOf } from "@/lib/constants/tone";
import { pct } from "@/lib/format/number";
import { STATUS_COPY } from "./public.copy";

export interface ComponentRowProps {
  readonly name: string;
  readonly state: ComponentState;
  /** Over the last 90 days; `null` renders the em dash. */
  readonly uptime: number | null;
  /** Exactly 90 entries, oldest → newest. */
  readonly days: readonly DayBarDto[];
  readonly timeZone: string;
}

/**
 * 54 §12.2 — one `.sp-row`: the name, the status word, the 90-day percentage, and the bar
 * strip. The strip is a single `role="img"`, so no individual day is focusable or labelled.
 */
export function ComponentRow({
  name,
  state,
  uptime,
  days,
  timeZone,
}: ComponentRowProps): ReactElement {
  return (
    <div className="sp-row">
      <div className="sp-l">
        <b>{name}</b>
        <span>
          {/* `maintenance` is not a `TONE` key, so it renders untoned — as in the source. */}
          <span className={toneOf(state)}>{STATUS_COPY.word[state]}</span>{" "}
          <span className="mono lab">{pct(uptime)}</span>
        </span>
      </div>
      <DayBars bars={days} label={STATUS_COPY.uptimeLabel(name)} timeZone={timeZone} />
    </div>
  );
}
