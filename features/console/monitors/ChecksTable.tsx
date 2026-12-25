"use client";

import type { ReactElement } from "react";
import { Table, Waterfall, type Column } from "@/features/console/kit";
import type { Check } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { num } from "@/lib/format/number";
import { causeWords, errWord } from "@/lib/format/text";
import { ago, hms } from "@/lib/format/time";
import { DETAIL } from "./monitors.copy";

export interface ChecksTableProps {
  /** `checksOf(m, 12)`, newest first. */
  readonly checks: readonly Check[];
  readonly paused: boolean;
  readonly now: Ms;
  readonly timeZone: string;
}

/** 53 §3.3 — `fall(c)`: the four-phase bar, or the cause words when the check failed. */
function waterfall(c: Check): ReactElement {
  return c.ok ? (
    <Waterfall dns={c.dns} tcp={c.tcp} tls={c.tls} ttfb={c.ttfb} total={c.total} />
  ) : (
    <span className="lab">{causeWords(c.error)}</span>
  );
}

/** 53 §6.5 (b) — the "Recent checks" table. */
export function ChecksTable({ checks, paused, now, timeZone }: ChecksTableProps): ReactElement {
  const columns: readonly Column<Check>[] = [
    {
      header: DETAIL.colWhen,
      cell: (c) => (
        <>
          <span className="mono">{hms(c.at, timeZone)}</span>{" "}
          <span className="lab">{ago(c.at, now)}</span>
        </>
      ),
    },
    { header: DETAIL.colFrom, cell: (c) => <span className="mono">{c.region}</span> },
    { header: DETAIL.colKind, cell: (c) => c.kind, className: "hide-s" },
    {
      header: DETAIL.colResult,
      cell: (c) =>
        c.ok ? <span className="ok">{c.code || "ok"}</span> : <b className="bad">{errWord(c)}</b>,
    },
    { header: DETAIL.colTotal, cell: (c) => `${num(c.total)} ms`, numeric: true },
    { header: DETAIL.colWaterfall, cell: waterfall, className: "hide-s" },
  ];

  return (
    <Table
      columns={columns}
      rows={checks}
      rowKey={(c) => `${c.at}-${c.region}-${c.kind}`}
      empty={{ text: paused ? DETAIL.emptyPaused : DETAIL.emptyNoChecks }}
    />
  );
}
