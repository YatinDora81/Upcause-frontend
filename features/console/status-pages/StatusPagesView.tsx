"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Box, Button } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import type { Role, StatusPage } from "@/lib/api/contracts";
import { systemClock } from "@/lib/clock";
import { ask, can, toast, useApi, useConsole } from "@/lib/store";
import { openDomainForm } from "./DomainForm";
import { openEditPage, openNewPage, type PageTarget } from "./PageForm";
import { StatusPageCard } from "./StatusPageCard";
import { openUpdateForm, type UpdateIncident } from "./UpdateForm";
import { COPY } from "./status-pages.copy";

interface ViewData {
  readonly role: Role;
  readonly pages: readonly StatusPage[];
  readonly groups: readonly PageTarget[];
  readonly monitors: readonly PageTarget[];
  readonly incidents: readonly UpdateIncident[];
  readonly timeZone: string;
}

/**
 * 54 §12.1 — the admin side of Status pages.
 *
 * `groups`, `monitors` and `incidents` are loaded here rather than inside each dialog: the
 * source's `pageForm`/`new-update` read them straight off `db` at open time, and fetching them
 * once with the pages keeps a dialog from opening onto an empty option list.
 */
export function StatusPagesView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const rev = snap?.rev ?? -1;
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const timeZone = systemClock.timeZone();
      const [pages, groups, monitors, incidents, session] = await Promise.all([
        api.statusPages.pages(),
        api.groups.list(),
        api.monitors.list(),
        api.incidents.list(),
        api.session.me(),
      ]);
      if (!live || !pages.ok || !session.ok) return;
      setData({
        role: session.data.user.role,
        pages: pages.data,
        groups: groups.ok ? groups.data.map((g) => ({ id: g.id, name: g.name })) : [],
        monitors: monitors.ok ? monitors.data.items.map((m) => ({ id: m.id, name: m.name })) : [],
        incidents: incidents.ok
          ? incidents.data.items.map((i) => ({ id: i.id, name: i.name }))
          : [],
        timeZone,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  // §7.3 — the hydration contract. Every hook above runs unconditionally, and this guard is
  // the first thing the body does, so the server HTML and the hydrating render are identical.
  if (!snap || data === null) {
    return (
      <>
        <PageHead title={COPY.title} sub={COPY.lede} />
        <Skeleton height="380px" radius="var(--r4)" />
      </>
    );
  }

  const member = can(data.role, "member");
  const newButton = (
    <Button
      small
      kind="btn-f"
      icon="plus"
      label={COPY.newPage}
      onClick={() => openNewPage(data.role, data.groups, data.monitors)}
    />
  );

  const remove = (page: StatusPage): void => {
    if (!api) return;
    void (async () => {
      // `ACT["del-page"]` carries no role check — the button is simply hidden (§10.3.2).
      if (!(await ask(COPY.confirm.text, COPY.confirm.ok))) return;
      const result = await api.statusPages.deletePage(page.id);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(COPY.deleted, "ok");
    })();
  };

  const checkDomain = (page: StatusPage, domainId: string): void => {
    if (!api) return;
    void (async () => {
      const result = await api.statusPages.verifyDomain(page.id, domainId);
      if (!result.ok) return;
      const domain = result.data.domains.find((d) => d.id === domainId);
      if (domain) toast(COPY.domain.found(domain.host), "ok");
    })();
  };

  return (
    <>
      <PageHead title={COPY.title} sub={COPY.lede} actions={member ? newButton : null} />
      {data.pages.length === 0 ? (
        <Box as="section">
          <EmptyState
            title={COPY.empty.title}
            description={COPY.empty.description}
            action={member ? newButton : undefined}
          />
        </Box>
      ) : (
        data.pages.map((page) => (
          <StatusPageCard
            key={page.id}
            page={page}
            timeZone={data.timeZone}
            canEdit={member}
            onPostUpdate={() => openUpdateForm(data.role, page.id, data.incidents)}
            onEdit={() => openEditPage(page, data.groups, data.monitors)}
            onAddDomain={() => openDomainForm(data.role, page.id)}
            onDelete={() => remove(page)}
            onCheckDomain={(domainId) => checkDomain(page, domainId)}
          />
        ))
      )}
    </>
  );
}
