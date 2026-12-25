import type { CSSProperties, ReactElement } from "react";
import type { WeekStat } from "@/lib/api/contracts";
import { Card, Table, type Column } from "@/features/console/kit";
import { dayS } from "@/lib/format/time";
import { showDur } from "./insights-math";
import { TRENDS } from "./insights.copy";

/** 55 §D.4 — the source writes this geometry on the element; the frozen CSS has no class for it. */
const FOOTNOTE: CSSProperties = { padding: "0 18px 16px" };

export interface DetectAckRecoverProps {
  /** `api.insights.trends()` — twelve weeks, oldest first, each median an UPPER median. */
  readonly weeks: readonly WeekStat[];
  readonly timeZone: string;
}

/**
 * 55 §A.3.3 — the "Detect, acknowledge, recover" card.
 *
 * Every cell is already computed: `detect` is detected − started, `acknowledge` is acked −
 * **detected**, `recover` is resolved − **started**, and each is the higher of the two middle
 * values for an even-length week, never an average. `showDur` only paints the `—`.
 */
export function DetectAckRecover({ weeks, timeZone }: DetectAckRecoverProps): ReactElement {
  const columns: readonly Column<WeekStat>[] = [
    { header: TRENDS.colWeek, cell: (w) => dayS(w.from, timeZone) },
    { header: TRENDS.colIncidents, cell: (w) => w.incidents, numeric: true },
    { header: TRENDS.colDetect, cell: (w) => showDur(w.detect), numeric: true },
    { header: TRENDS.colAcknowledge, cell: (w) => showDur(w.acknowledge), numeric: true },
    { header: TRENDS.colRecover, cell: (w) => showDur(w.recover), numeric: true },
  ];

  // Weeks with at least one incident, newest first. `filter` already copied the array.
  const rows = weeks.filter((w) => w.incidents).reverse();

  return (
    <Card title={TRENDS.tableTitle}>
      <Table
        columns={columns}
        rows={rows}
        rowKey={(w) => String(w.from)}
        empty={{ text: TRENDS.empty }}
      />
      <p className="lab" style={FOOTNOTE}>
        {TRENDS.footnote}
      </p>
    </Card>
  );
}
