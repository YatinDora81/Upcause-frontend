"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Tag } from "@/components/kit";
import { Card, CopyRow, Note } from "@/features/console/kit";
import { Tile } from "@/components/kit";
import type { Role, SsoDomain } from "@/lib/api/contracts";
import { PLANS, type PlanId } from "@/lib/constants/domain";
import { ROUTES } from "@/lib/constants/routes";
import { ask } from "@/lib/store/dialogStore";
import { can } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { KeysTab } from "./KeysTab";

interface SecurityData {
  readonly plan: PlanId;
  readonly role: Role;
  readonly domains: readonly SsoDomain[];
}

/**
 * Settings → Security (§18): SSO domains proven by DNS, then API keys.
 */
export function SecurityTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<SecurityData | null>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [plan, session, domains] = await Promise.all([
        api.plan.current(),
        api.session.me(),
        api.sso.domains(),
      ]);
      if (!live || !plan.ok || !session.ok || !domains.ok) return;
      setData({ plan: plan.data.plan, role: session.data.user.role, domains: domains.data });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) return <Skeleton height="420px" radius="var(--r4)" />;

  const plan = PLANS[data.plan];
  const adm = can(data.role, "admin");

  const add = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!api) return;
    void (async () => {
      const result = await api.sso.addDomain(draft);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      setDraft("");
    })();
  };

  const check = (domain: string): void => {
    if (!api) return;
    void (async () => {
      const result = await api.sso.checkDomain(domain);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(domain + " is proven.", "ok");
    })();
  };

  const remove = (domain: string): void => {
    if (!api) return;
    void (async () => {
      const yes = await ask(
        "People with an address there sign in the usual way again.",
        "Remove",
      );
      if (!yes) return;
      const result = await api.sso.removeDomain(domain);
      if (!result.ok) toast(result.error.message, "bad");
    })();
  };

  return (
    <>
      <Card
        title="Single sign-on"
        action={<Tag status={plan.sso ? "ok" : ""} text={plan.sso ? "On this plan" : "Business plan only"} />}
      >
        <div className="bb stack">
          <p>
            A domain counts once its DNS record is found: typing it in proves nothing. After that,
            people with an address at the domain sign in through your identity provider.
          </p>
          {plan.sso ? null : (
            <Note>
              Single sign-on is part of the Business plan. Domains you add here are kept, and work
              once the plan has it. <Link href={ROUTES.plans}>See plans</Link>
            </Note>
          )}
          {data.domains.map((s) => (
            <Tile className="stack" key={s.domain}>
              <div className="row sb">
                <code>{s.domain}</code>
                <Tag status={s.ok ? "ok" : "warn"} text={s.ok ? "Proven" : "Not proven yet"} />
              </div>
              {s.ok ? null : (
                <div>
                  <span className="lab">Add this TXT record to {s.domain}, then check</span>
                  <CopyRow value={s.token} />
                </div>
              )}
              {adm ? (
                <div className="row">
                  {s.ok ? null : (
                    <Button small label="Check DNS" onClick={() => check(s.domain)} />
                  )}
                  <Button small label="Remove" onClick={() => remove(s.domain)} />
                </div>
              ) : null}
            </Tile>
          ))}
          {adm ? (
            <form className="row" onSubmit={add}>
              <input
                className="in q"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="example.com"
                autoComplete="off"
                spellCheck={false}
                aria-label="Domain"
              />
              <Button small type="submit" label="Add a domain" />
            </form>
          ) : null}
        </div>
      </Card>
      <KeysTab />
    </>
  );
}
