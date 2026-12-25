"use client";

import type { ReactElement } from "react";
import { Table, type EmptyStateProps } from "@/features/console/kit";
import { monitorHref } from "@/lib/constants/routes";
import { MONITOR_COLUMNS, type MonitorRow } from "./monitor-columns";

export interface MonitorsTableProps {
  readonly rows: readonly MonitorRow[];
  readonly empty: EmptyStateProps;
}

/**
 * 53 §4.3 — the monitors table. It sits in its own wrapper inside the card so that
 * `.box>:last-child>.scroll:last-child` still rounds the bottom corners (50 §3.8), which is
 * the same wrapper the source needed for its `#mlist` partial re-render.
 */
export function MonitorsTable({ rows, empty }: MonitorsTableProps): ReactElement {
  return (
    <div>
      <Table
        columns={MONITOR_COLUMNS}
        rows={rows}
        rowKey={(row) => row.monitor.id}
        href={(row) => monitorHref(row.monitor.id)}
        empty={empty}
      />
    </div>
  );
}
