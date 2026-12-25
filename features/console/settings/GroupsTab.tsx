"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Chip } from "@/components/kit";
import { Card, Note, Row, Table, type Column } from "@/features/console/kit";
import type { Group } from "@/lib/api/contracts";
import { ask } from "@/lib/store/dialogStore";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { GroupForm } from "./GroupForm";

interface GroupRow {
  readonly group: Group;
  readonly monitors: number;
}

interface GroupsData {
  readonly rows: readonly GroupRow[];
  /** `[tag, count]`, in first-appearance order across `db.monitors`. */
  readonly tags: readonly (readonly [string, number])[];
}

/** 55 §C.8 — Settings → Groups and tags. */
export function GroupsTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<GroupsData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [groups, monitors] = await Promise.all([api.groups.list(), api.monitors.list()]);
      if (!live || !groups.ok || !monitors.ok) return;
      const counts = new Map<string, number>();
      for (const m of monitors.data.items) {
        for (const t of m.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
      setData({
        rows: groups.data.map((group) => ({
          group,
          monitors: monitors.data.items.filter((m) => m.group === group.id).length,
        })),
        tags: [...counts],
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) {
    return (
      <div className="cols eq">
        <Skeleton height="420px" radius="var(--r4)" />
        <Skeleton height="220px" radius="var(--r4)" />
      </div>
    );
  }

  // 55 §C.8.1 — no permission gate on Delete here, as in the source.
  const remove = (g: Group): void => {
    if (!api) return;
    void (async () => {
      const yes = await ask(
        "Delete this group? Its monitors stay and lose the group.",
        "Delete group",
      );
      if (!yes) return;
      const result = await api.groups.remove(g.id);
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast("Group deleted.", "ok");
    })();
  };

  const columns: readonly Column<GroupRow>[] = [
    { header: "Group", cell: (r) => <b>{r.group.name}</b> },
    { header: "Monitors", cell: (r) => r.monitors, numeric: true },
    {
      header: "",
      cell: (r) => <Button small kind="btn-d" label="Delete" onClick={() => remove(r.group)} />,
    },
  ];

  return (
    <div className="cols eq">
      <div className="stack">
        <Card title="Groups">
          <Table
            columns={columns}
            rows={data.rows}
            rowKey={(r) => r.group.id}
            empty={{
              title: "No groups yet",
              description:
                "A group is the unit for alert grouping, status page components and dashboards.",
            }}
          />
        </Card>
        <Card title="Add a group">
          <GroupForm />
        </Card>
      </div>
      <Card title="Tags">
        <div className="bb">
          <Row as="p">
            {data.tags.length === 0 ? (
              <span className="lab">No tags yet. Add them when you create or edit a monitor.</span>
            ) : (
              data.tags.map(([tag, count]) => (
                // 55 §C.8.3 — two spaces between the name and the count; the span preserves them.
                <Chip
                  key={tag}
                  label={<span style={{ whiteSpace: "pre-wrap" }}>{`#${tag}  ${count}`}</span>}
                />
              ))
            )}
          </Row>
          <Note style={{ marginTop: 12 }}>
            A monitor has one group and many tags. Tags are for filters and maintenance scopes.
          </Note>
        </div>
      </Card>
    </div>
  );
}
