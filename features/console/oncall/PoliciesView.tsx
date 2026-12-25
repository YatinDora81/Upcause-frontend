"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button } from "@/components/kit";
import type { Monitor, Policy, Role } from "@/lib/api/contracts";
import { ask } from "@/lib/store/dialogStore";
import { can, need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { PolicyCard } from "./PolicyCard";
import { openEditPolicy, openNewPolicy } from "./PolicyEditor";
import { ONCALL_COPY, confirmPolicyText, type OncallLists } from "./oncall.copy";

interface ViewData {
  readonly role: Role;
  readonly me: string;
  readonly policies: readonly Policy[];
  readonly monitors: readonly Monitor[];
  readonly lists: OncallLists;
}

/**
 * 54 §10.3 — On-call → Escalation policies.
 *
 * **No empty state**: zero policies renders nothing below the tabs. That is the source, not an
 * omission (architecture §6.7).
 */
export function PoliciesView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [policies, schedules, integrations, monitors, members, session] = await Promise.all([
        api.oncall.policies(),
        api.oncall.schedules(),
        api.integrations.list(),
        api.monitors.list(),
        api.team.members(),
        api.session.me(),
      ]);
      if (
        !live ||
        !policies.ok ||
        !schedules.ok ||
        !integrations.ok ||
        !monitors.ok ||
        !members.ok ||
        !session.ok
      ) {
        return;
      }
      setData({
        role: session.data.user.role,
        me: session.data.user.id,
        policies: policies.data,
        monitors: monitors.data.items,
        lists: {
          schedules: schedules.data,
          users: members.data,
          integrations: integrations.data,
        },
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  const role = data?.role;

  const newPolicy = (): void => {
    if (!data) return;
    openNewPolicy(role, data.lists, data.me);
  };

  const edit = (p: Policy): void => {
    if (!data) return;
    openEditPolicy(p, data.lists, data.me);
  };

  const remove = (p: Policy): void => {
    if (!api || !data) return;
    // The source looks the policy up BEFORE the role check; the lookup is this argument.
    if (!need(role, "member")) return;
    if (p.default) {
      toast(
        "Every monitor without its own policy uses this one. Make another policy the default first.",
        "warn",
      );
      return;
    }
    if (data.monitors.some((m) => m.policy === p.id)) {
      toast("In use: a monitor still points at this policy.", "warn");
      return;
    }
    void (async () => {
      const confirmed = await ask(confirmPolicyText(p.name), ONCALL_COPY.policies.confirmOk);
      if (!confirmed) return;
      const result = await api.oncall.deletePolicy(p.id);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(ONCALL_COPY.policies.deleted, "ok");
    })();
  };

  if (!snapshot || data === null) {
    return <Skeleton height="320px" radius="var(--r4)" />;
  }

  const member = can(role, "member");

  return (
    <>
      {/* 54 §10.1 puts this in `head()`'s top-right. The shared `on-call/layout.tsx` owns
          `PageHead`, is a Server Component and cannot be role-gated, so the action sits at
          the top of the tab body. See deviations.md 2026-12-25 §62. */}
      {member ? (
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <Button
            small
            kind="btn-f"
            icon="plus"
            label={ONCALL_COPY.policies.newPolicy}
            onClick={newPolicy}
          />
        </div>
      ) : null}

      {data.policies.map((p) => (
        <PolicyCard
          key={p.id}
          policy={p}
          lists={data.lists}
          used={data.monitors.filter((m) => m.policy === p.id || (p.default && !m.policy)).length}
          member={member}
          onEdit={edit}
          onDelete={remove}
        />
      ))}
    </>
  );
}
