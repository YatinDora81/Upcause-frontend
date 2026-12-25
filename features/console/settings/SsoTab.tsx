"use client";

import Link from "next/link";
import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Card, Note } from "@/features/console/kit";
import type { Role, SsoConnection } from "@/lib/api/contracts";
import { PLANS, type Plan } from "@/lib/constants/domain";
import { ROUTES } from "@/lib/constants/routes";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { SsoForm } from "./SsoForm";

interface SsoData {
  readonly plan: Plan;
  readonly connection: SsoConnection | null;
  readonly role: Role;
}

/** 55 §C.5 — Settings → Single sign-on. */
export function SsoTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<SsoData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [plan, connection, session] = await Promise.all([
        api.plan.current(),
        api.sso.get(),
        api.session.me(),
      ]);
      if (!live || !plan.ok || !connection.ok || !session.ok) return;
      setData({
        plan: PLANS[plan.data.plan],
        connection: connection.data,
        role: session.data.user.role,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) return <Skeleton height="420px" radius="var(--r4)" />;

  const ok = data.plan.sso;
  const c = data.connection;
  // The source's `done()` → `render()` rebuilds the form from the stored connection, dropping
  // the typed secret and showing the normalised domains. The key remounts it on exactly that.
  const formKey =
    c === null ? "new" : `${c.issuer}|${c.client_id}|${c.domains.join(",")}|${c.enforced}`;

  return (
    <>
      {ok ? null : (
        // 55 §C.5.1 — no trailing period after the link; the sentence ends on the plan name.
        <Note>
          Single sign-on needs the business plan. You are on {data.plan.name}.{" "}
          <Link href={ROUTES.settingsPlan}>See the plans</Link>
        </Note>
      )}
      <Card title="OpenID Connect">
        <SsoForm key={formKey} connection={c} enabled={ok} role={data.role} />
      </Card>
    </>
  );
}
