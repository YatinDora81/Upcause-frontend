"use client";

import Link from "next/link";
import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Icon, Tag } from "@/components/kit";
import { Card, EmptyState, PageHead, Stat, StatGrid, Table, type Column } from "@/features/console/kit";
import type { RegisteredDomain, Site } from "@/lib/api/contracts";
import { systemClock, type Ms } from "@/lib/clock";
import { EXPIRY_WARN } from "@/lib/constants/domain";
import { monitorHref } from "@/lib/constants/routes";
import { dayS } from "@/lib/format/time";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { MonitorsTabs } from "./MonitorsTabs";

interface SitesData {
  readonly sites: readonly Site[];
  readonly domains: readonly RegisteredDomain[];
  readonly monitorCount: number;
  readonly names: Readonly<Record<string, string>>;
  readonly now: Ms;
  readonly timeZone: string;
}

const daysTo = (t: Ms, now: Ms): number => Math.floor((t - now) / 86_400_000);

const leftTag = (t: Ms, now: Ms): ReactElement => {
  const d = daysTo(t, now);
  const text = d < 0 ? "Expired" : d === 0 ? "Runs out today" : d + (d === 1 ? " day left" : " days left");
  const status = d <= EXPIRY_WARN[2] ? "bad" : d <= EXPIRY_WARN[0] ? "warn" : "ok";
  return <Tag status={status} text={text} />;
};

/**
 * Sites (§12): one certificate per https host and one domain per registered domain.
 * Neither needs a monitor of its own.
 */
export function SitesView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<SitesData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [sites, monitors] = await Promise.all([api.monitors.sites(), api.monitors.list()]);
      if (!live || !sites.ok || !monitors.ok) return;
      const names: Record<string, string> = {};
      monitors.data.items.forEach((m) => {
        names[m.id] = m.name;
      });
      setData({
        sites: sites.data.sites,
        domains: sites.data.domains,
        monitorCount: monitors.data.total,
        names,
        now: systemClock.now(),
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) {
    return (
      <>
        <Skeleton height="80px" radius="var(--r4)" />
        <Skeleton height="320px" radius="var(--r4)" />
      </>
    );
  }

  const { sites, domains, monitorCount, names, now, timeZone } = data;
  const covered = sites.reduce((n, s) => n + s.monitorIds.length, 0);
  const sc = sites.filter((s) => daysTo(s.cert, now) <= EXPIRY_WARN[0]).length;
  const sd = domains.filter((d) => daysTo(d.expires, now) <= EXPIRY_WARN[0]).length;
  const warn = EXPIRY_WARN;

  const certCols: readonly Column<Site>[] = [
    {
      header: "Site",
      cell: (s) => (
        <div className="nm">
          <Icon name="lock" />
          <b>{s.host}</b>
        </div>
      ),
    },
    {
      header: "Runs out",
      cell: (s) => (
        <>
          {leftTag(s.cert, now)}
          <small>{dayS(s.cert, timeZone)}</small>
        </>
      ),
    },
    { header: "Issued by", cell: (s) => s.issuer, className: "hide-s" },
    {
      header: "Monitors",
      cell: (s) =>
        s.monitorIds.map((id, i) => (
          <span key={id}>
            {i ? ", " : ""}
            <Link href={monitorHref(id)}>{names[id] ?? id}</Link>
          </span>
        )),
    },
  ];

  const domainCols: readonly Column<RegisteredDomain>[] = [
    {
      header: "Domain",
      cell: (d) => (
        <div className="nm">
          <b>{d.domain}</b>
        </div>
      ),
    },
    {
      header: "Runs out",
      cell: (d) => (
        <>
          {leftTag(d.expires, now)}
          <small>{dayS(d.expires, timeZone)}</small>
        </>
      ),
    },
    { header: "Sites", cell: (d) => d.hosts.join(", ") },
  ];

  return (
    <>
      <PageHead
        title="Monitors"
        sub="Every https address belongs to a site. Its certificate is watched once per site and its domain once per registered domain. Neither needs a monitor of its own."
      />
      <MonitorsTabs />
      {sites.length === 0 ? (
        <EmptyState
          title="No sites yet"
          description="A site appears here as soon as a monitor checks an https address."
        />
      ) : (
        <>
          <StatGrid>
            <Stat label="Sites" value={sites.length} note="one certificate each" />
            <Stat
              label="Certificates running out"
              value={sc}
              note={"within " + warn[0] + " days"}
              tone={sites.some((s) => daysTo(s.cert, now) <= warn[2]) ? "bad" : ""}
            />
            <Stat
              label="Registered domains"
              value={domains.length}
              note={sd ? sd + " running out within " + warn[0] + " days" : "none running out soon"}
            />
            <Stat label="Monitors covered" value={covered} note={"of " + monitorCount} />
          </StatGrid>
          <Card title="Certificates" action={<span className="lab">One per site, however many monitors point there</span>}>
            <Table
              columns={certCols}
              rows={sites}
              rowKey={(s) => s.host}
              empty={{ title: "No sites yet", description: "Add an https monitor." }}
            />
          </Card>
          <Card title="Domains" action={<span className="lab">One per registered domain, however many sites use it</span>}>
            <Table
              columns={domainCols}
              rows={domains}
              rowKey={(d) => d.domain}
              empty={{ title: "No domains yet", description: "A domain appears with the first https site." }}
            />
          </Card>
          <p className="micro">
            The team is told {warn.slice(0, -1).join(", ")} and {warn[warn.length - 1]} days before a
            certificate or a domain runs out.
          </p>
        </>
      )}
    </>
  );
}
