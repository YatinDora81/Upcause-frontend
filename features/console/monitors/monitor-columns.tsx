import { Chip, Tag } from "@/components/kit";
import { Dot, Strip, type Column, type StripCheck } from "@/features/console/kit";
import type { Monitor } from "@/lib/api/contracts";
import { TYPES } from "@/lib/constants/domain";
import { every, pct } from "@/lib/format/number";
import { LIST, monitorStatus } from "./monitors.copy";

/**
 * One table row: the monitor plus the three values the list derives from the engine. They are
 * read once in `MonitorsView` rather than per cell, so a cell never awaits.
 */
export interface MonitorRow {
  readonly monitor: Monitor;
  /** 53 §3.1 — oldest → newest, 14 slots for a heartbeat and 30 for anything probed. */
  readonly strip: readonly StripCheck[];
  /** 53 §3.2 — already resolved to its final string. */
  readonly last: string;
  readonly uptime30: number | null;
}

/** 53 §4.3 — the seven columns, in order. `hide-s` drops four of them at the small breakpoint. */
export const MONITOR_COLUMNS: readonly Column<MonitorRow>[] = [
  {
    header: LIST.colMonitor,
    cell: ({ monitor }) => (
      <span className="nm">
        <Dot status={monitorStatus(monitor)} />
        <span>
          <b>{monitor.name}</b>
          <small>{monitor.target || LIST.noTarget}</small>
        </span>
      </span>
    ),
  },
  {
    header: LIST.colType,
    cell: ({ monitor }) => <Chip label={TYPES[monitor.type][1]} />,
    className: "hide-s",
  },
  {
    header: LIST.colRecent,
    cell: (row) => <Strip checks={row.strip} />,
    className: "hide-s",
  },
  { header: LIST.colLast, cell: (row) => row.last, numeric: true },
  {
    header: LIST.colUptime,
    cell: (row) => pct(row.uptime30),
    numeric: true,
    className: "hide-s",
  },
  {
    header: LIST.colEvery,
    cell: ({ monitor }) => every(monitor.interval),
    className: "hide-s",
  },
  { header: LIST.colStatus, cell: ({ monitor }) => <Tag status={monitorStatus(monitor)} /> },
];
