import type { ReactElement } from "react";
import type { GroupHealth } from "@/lib/api/contracts";
import { Tag } from "@/components/kit";
import { Card, Table, type Column } from "@/features/console/kit";
import { pct } from "@/lib/format/number";
import { OVERVIEW } from "./insights.copy";

export interface HealthByGroupProps {
  /** `api.insights.overview().groups` — already bucketed, "No group" last, empties dropped. */
  readonly rows: readonly GroupHealth[];
}

/**
 * 55 §A.2.3 — the "Health by group" card. The `Now` tag is the repository's `now` field:
 * `suspect` has already collapsed into `degraded` there, so there is no third tag to add.
 */
const COLUMNS: readonly Column<GroupHealth>[] = [
  { header: OVERVIEW.colGroup, cell: (g) => <b>{g.name}</b> },
  { header: OVERVIEW.colMonitors, cell: (g) => g.monitors, numeric: true },
  { header: OVERVIEW.colUptime, cell: (g) => pct(g.uptime, 3), numeric: true },
  { header: OVERVIEW.colIncidents, cell: (g) => g.incidents, numeric: true },
  { header: OVERVIEW.colNow, cell: (g) => <Tag status={g.now} /> },
];

export function HealthByGroup({ rows }: HealthByGroupProps): ReactElement {
  return (
    <Card title={OVERVIEW.healthTitle}>
      <Table
        columns={COLUMNS}
        rows={rows}
        rowKey={(g) => g.name}
        empty={{ text: OVERVIEW.healthEmpty }}
      />
    </Card>
  );
}
