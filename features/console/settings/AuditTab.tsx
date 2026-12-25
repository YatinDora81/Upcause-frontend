"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Box, Chip } from "@/components/kit";
import { Segmented, Table, type Column } from "@/features/console/kit";
import type { AuditEntry } from "@/lib/api/contracts";
import { systemClock } from "@/lib/clock";
import { PLANS } from "@/lib/constants/domain";
import { dt } from "@/lib/format/time";
import { consoleStore } from "@/lib/store/consoleStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { AUDIT_VIA_OPTIONS, FILTER_BAR, retentionWords } from "./settings.copy";

/** `db.audit` rows have no id of their own, so the key carries the position in the list. */
interface AuditRow {
  readonly key: string;
  readonly entry: AuditEntry;
  readonly who: string;
}

interface AuditData {
  readonly rows: readonly AuditRow[];
  readonly retention: number;
  readonly timeZone: string;
}

/** 55 §C.6 — Settings → Audit log. Rows render in `db.audit` order; there is no sort here. */
export function AuditTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const av = snapshot?.ui.av ?? "all";
  const [data, setData] = useState<AuditData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [entries, members, keys, plan] = await Promise.all([
        api.audit.list({ via: av }),
        api.team.members(),
        api.keys.list(),
        api.plan.current(),
      ]);
      if (!live || !entries.ok || !members.ok || !keys.ok || !plan.ok) return;
      // `actorName()` lives behind the seam: users first, then API keys, then the raw id.
      const who = (id: string): string =>
        members.data.find((u) => u.id === id)?.name ??
        keys.data.find((k) => k.id === id)?.name ??
        id;
      setData({
        rows: entries.data.items.map((entry, i) => ({
          key: `${i}:${entry.at}:${entry.action}`,
          entry,
          who: who(entry.actor),
        })),
        retention: PLANS[plan.data.plan].audit,
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev, av]);

  if (!snapshot || data === null) return <Skeleton height="420px" radius="var(--r4)" />;

  const { rows, retention, timeZone } = data;

  const columns: readonly Column<AuditRow>[] = [
    { header: "When", cell: (r) => dt(r.entry.at, timeZone) },
    { header: "Who", cell: (r) => <b>{r.who}</b> },
    // 55 §C.6.3 — the chip prints the raw lowercase `via`, unlike the capitalised filter labels.
    { header: "Through", cell: (r) => <Chip label={r.entry.via} /> },
    { header: "Did", cell: (r) => <span className="mono">{r.entry.action}</span> },
    { header: "To", cell: (r) => r.entry.object },
    {
      header: "From",
      cell: (r) => <span className="mono lab">{r.entry.ip}</span>,
      className: "hide-s",
    },
  ];

  return (
    <Box as="section">
      <div className={FILTER_BAR}>
        <Segmented
          value={av}
          options={AUDIT_VIA_OPTIONS}
          onChange={(next) => consoleStore.setUi({ av: next })}
        />
        <span className="lab">
          Written in the same transaction as the change. Your plan keeps {retentionWords(retention)}{" "}
          searchable.
        </span>
      </div>
      <Table
        columns={columns}
        rows={rows}
        rowKey={(r) => r.key}
        empty={{ text: "Nothing was changed through this door yet." }}
      />
    </Box>
  );
}
