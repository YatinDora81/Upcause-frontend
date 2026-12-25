"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Icon } from "@/components/kit";
import { Card, PageHead, Table, type Column } from "@/features/console/kit";
import type { ContactMethod, Integration, Role } from "@/lib/api/contracts";
import { CH_ICON, KIND_CH, KIND_LABEL } from "@/lib/constants/channels";
import { PLANS } from "@/lib/constants/domain";
import { ask } from "@/lib/store/dialogStore";
import { can, need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { openIntegrationForm } from "./IntegrationForm";
import { NineChannels } from "./NineChannels";
import { COPY, TEST_DELAY_MS } from "./integrations.copy";

interface ViewData {
  readonly role: Role;
  readonly integrations: readonly Integration[];
  /** Mine **and** verified — an unverified contact is never a channel (54 §11.1). */
  readonly verified: readonly ContactMethod[];
  readonly paid: boolean;
}

/**
 * 54 §11.1 — Integrations.
 *
 * §7.3: the first client render reads a `null` snapshot, exactly as the server did, so the
 * skeleton below is the prerendered body and hydration cannot mismatch.
 */
export function IntegrationsView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const reduced = useReducedMotion();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [integrations, contacts, plan, session] = await Promise.all([
        api.integrations.list(),
        api.oncall.contacts(),
        api.plan.current(),
        api.session.me(),
      ]);
      if (!live || !integrations.ok || !contacts.ok || !plan.ok || !session.ok) return;
      setData({
        role: session.data.user.role,
        integrations: integrations.data,
        verified: contacts.data.filter((c) => c.verified),
        paid: PLANS[plan.data.plan].paid > 0,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  const role = data?.role;

  const test = (n: Integration): void => {
    if (!api) return;
    toast(COPY.toast.onItsWay(n.name));
    void (async () => {
      const result = await api.integrations.test(n.id);
      if (!result.ok || !result.data.accepted) return;
      setTimeout(
        () => toast(COPY.toast.accepted(KIND_LABEL[result.data.kind]), "ok"),
        reduced ? 0 : TEST_DELAY_MS,
      );
    })();
  };

  const remove = (n: Integration): void => {
    if (!api || !need(role, "admin")) return;
    void (async () => {
      if (!(await ask(COPY.confirm.text, COPY.confirm.ok))) return;
      const result = await api.integrations.remove(n.id);
      // The seam owns the in-use rule; its message is the source's own string.
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(COPY.toast.deleted, "ok");
    })();
  };

  const addButton = (
    <Button
      small
      kind="btn-f"
      icon="plus"
      label={COPY.add}
      onClick={() => openIntegrationForm(role)}
    />
  );
  const admin = can(role, "admin");

  const columns: readonly Column<Integration>[] = [
    {
      header: COPY.tools.name,
      cell: (n) => (
        <span className="nm">
          <Icon name={CH_ICON[KIND_CH[n.kind]]} />
          <b>{n.name}</b>
        </span>
      ),
    },
    { header: COPY.tools.kind, cell: (n) => KIND_LABEL[n.kind] },
    { header: COPY.tools.goesTo, cell: (n) => n.hint, className: "hide-s" },
    {
      header: "",
      // The source writes this one-off alignment inline; there is no class for it.
      cell: (n) => (
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <Button small label={COPY.tools.test} onClick={() => test(n)} />
          <Button small kind="btn-d" label={COPY.tools.remove} onClick={() => remove(n)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHead title={COPY.title} sub={COPY.lede} actions={admin ? addButton : null} />
      {!snapshot || data === null ? (
        <>
          <Skeleton height="240px" radius="var(--r4)" />
          <Skeleton height="420px" radius="var(--r4)" />
        </>
      ) : (
        <>
          <Card title={COPY.tools.card}>
            <Table
              columns={columns}
              rows={data.integrations}
              rowKey={(n) => n.id}
              empty={{
                title: COPY.tools.empty.title,
                description: COPY.tools.empty.description,
                action: admin ? addButton : undefined,
              }}
            />
          </Card>
          <NineChannels
            paid={data.paid}
            push={data.verified.some((c) => c.kind === "push")}
            phone={data.verified.some((c) => c.kind === "phone")}
            slack={data.integrations.some((n) => n.kind === "slack_app")}
            discord={data.integrations.some((n) => n.kind === "discord")}
            telegram={
              data.integrations.some((n) => n.kind === "telegram_chat") ||
              data.verified.some((c) => c.kind === "telegram")
            }
            webhook={data.integrations.some((n) => n.kind === "webhook")}
          />
        </>
      )}
    </>
  );
}
