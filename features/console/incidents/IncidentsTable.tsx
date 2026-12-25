import type { ReactElement } from "react";
import { Chip, Tag } from "@/components/kit";
import {
  Dot,
  LiveDuration,
  Table,
  type Column,
  type EmptyStateProps,
} from "@/features/console/kit";
import type { Incident } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { incidentHref } from "@/lib/constants/routes";
import { dt, dur } from "@/lib/format/time";
import { cap, causeWords } from "@/lib/format/text";
import { incidentDotStatus, incidentState, LIST } from "./incidents.copy";

export interface IncidentsTableProps {
  readonly rows: readonly Incident[];
  /** How many incidents share each alert group, counted over every incident, not the filtered set. */
  readonly groupSizes: ReadonlyMap<string, number>;
  readonly now: Ms;
  readonly timeZone: string;
  readonly empty: EmptyStateProps;
}

/** 53 §7.5 — six columns, in order. */
export function IncidentsTable({
  rows,
  groupSizes,
  now,
  timeZone,
  empty,
}: IncidentsTableProps): ReactElement {
  const columns: readonly Column<Incident>[] = [
    {
      header: LIST.colIncident,
      cell: (i) => {
        const shared = groupSizes.get(i.group) ?? 1;
        return (
          <span className="nm">
            <Dot status={incidentDotStatus(i)} />
            <span>
              <b>{i.name}</b>
              <small>
                {i.id}
                {shared > 1 ? LIST.grouped(shared - 1) : ""}
              </small>
            </span>
          </span>
        );
      },
    },
    { header: LIST.colWhatFailed, cell: (i) => cap(causeWords(i.cause)) },
    {
      header: LIST.colSeverity,
      cell: (i) => <Chip label={cap(i.severity)} />,
      className: "hide-s",
    },
    { header: LIST.colStarted, cell: (i) => dt(i.started, timeZone), className: "hide-s" },
    {
      header: LIST.colLasted,
      cell: (i) =>
        i.resolved === undefined ? (
          <LiveDuration since={i.started} ssr={dur(now - i.started)} />
        ) : (
          dur(i.resolved - i.started)
        ),
      numeric: true,
    },
    { header: LIST.colState, cell: (i) => <Tag status={incidentState(i)} /> },
  ];

  return (
    <Table
      columns={columns}
      rows={rows}
      empty={empty}
      href={(i) => incidentHref(i.id)}
      rowKey={(i) => i.id}
    />
  );
}
