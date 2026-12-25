"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button } from "@/components/kit";
import { Card, CopyRow, Note, Table, type Column } from "@/features/console/kit";
import type { ApiKey, Role } from "@/lib/api/contracts";
import { systemClock, type Ms } from "@/lib/clock";
import { ago, dayS } from "@/lib/format/time";
import { consoleStore } from "@/lib/store/consoleStore";
import { ask } from "@/lib/store/dialogStore";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { KeyForm } from "./KeyForm";

interface KeysData {
  readonly role: Role;
  readonly keys: readonly ApiKey[];
  readonly now: Ms;
  readonly timeZone: string;
}

/**
 * 55 §C.3 — Settings → API keys.
 *
 * §C.1's render-time `ui.secret = ""` becomes the keys route's own unmount effect, which is
 * the restructuring that section asks for: the one-time secret cannot survive leaving the tab.
 */
export function KeysTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<KeysData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [session, keys] = await Promise.all([api.session.me(), api.keys.list()]);
      if (!live || !session.ok || !keys.ok) return;
      setData({
        role: session.data.user.role,
        keys: keys.data,
        now: systemClock.now(),
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  useEffect(
    () => () => {
      consoleStore.setUi({ secret: "" });
    },
    [],
  );

  if (!snapshot || data === null) {
    return (
      <>
        <Skeleton height="260px" radius="var(--r4)" />
        <Skeleton height="140px" radius="var(--r4)" />
      </>
    );
  }

  const { keys, now, timeZone, role } = data;
  const secret = snapshot.ui.secret;

  // 55 §C.3.2 — no permission check in the markup; the gate is in the handler path.
  const revoke = (k: ApiKey): void => {
    if (!api) return;
    void (async () => {
      const yes = await ask("Revoke this key? Anything using it stops working.", "Revoke key");
      if (!yes) return;
      const result = await api.keys.revoke(k.id);
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast("Revoked.", "ok");
    })();
  };

  const columns: readonly Column<ApiKey>[] = [
    { header: "Name", cell: (k) => <b>{k.name}</b> },
    { header: "May", cell: (k) => k.scopes.join(", ") },
    {
      header: "Last used",
      cell: (k) => (k.used ? ago(k.used, now) : "Never"),
      className: "hide-s",
    },
    { header: "Created", cell: (k) => dayS(k.created, timeZone), className: "hide-s" },
    {
      header: "",
      cell: (k) => <Button small kind="btn-d" label="Revoke" onClick={() => revoke(k)} />,
    },
  ];

  return (
    <>
      {secret === "" ? null : (
        <Note>
          Copy this key now. It is not shown again.
          <CopyRow as="span" value={secret} />
        </Note>
      )}
      <Card title="API keys">
        <Table
          columns={columns}
          rows={keys}
          rowKey={(k) => k.id}
          empty={{
            title: "No API keys",
            description: "Everything in these pages is in the API. A key lets a script do it.",
          }}
        />
      </Card>
      <Card title="Create a key">
        <KeyForm role={role} />
      </Card>
    </>
  );
}
