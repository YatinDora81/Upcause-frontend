"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Chip, LinkButton, Tag } from "@/components/kit";
import {
  Card,
  Dot,
  KeyValue,
  LiveDuration,
  Note,
  PageHead,
  RegionRow,
  Stack,
  type KeyValueRow,
} from "@/features/console/kit";
import type { CauseCode, IncidentDetail, RegionId, Role } from "@/lib/api/contracts";
import { systemClock, type Ms } from "@/lib/clock";
import { REGIONS } from "@/lib/constants/domain";
import { ROUTES, incidentHref, monitorHref } from "@/lib/constants/routes";
import { cap, causeWords, first } from "@/lib/format/text";
import { dt, dur } from "@/lib/format/time";
import { consoleStore } from "@/lib/store/consoleStore";
import { can, need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { EscalationLadder } from "./EscalationLadder";
import { Evidence } from "./Evidence";
import { IncidentTimeline } from "./IncidentTimeline";
import { WhoWasTold } from "./WhoWasTold";
import {
  DETAIL,
  incidentDotStatus,
  incidentState,
  voteList,
  type TargetDirectory,
} from "./incidents.copy";

interface DetailData {
  readonly detail: IncidentDetail;
  readonly role: Role;
  /** `db.pages[0]` — "Post a status update" only exists when the team has a status page. */
  readonly statusPage: boolean;
  readonly directory: TargetDirectory;
  readonly now: Ms;
  readonly timeZone: string;
}

function DetailSkeleton(): ReactElement {
  return (
    <>
      <Skeleton width="300px" height="34px" />
      <Skeleton height="120px" radius="var(--r4)" />
      <Skeleton height="380px" radius="var(--r4)" />
    </>
  );
}

/** 53 §8.3 — `ok` stays lowercase; `http_503` reads `HTTP 503`; anything else prints raw. */
const voteWords = (vote: CauseCode | "ok"): string =>
  vote === "ok" ? "ok" : /^http_/.test(vote) ? "HTTP " + vote.slice(5) : vote;

/** 53 §8 — one incident, end to end. Unknown id → `VIEWS.missing()`, via the console boundary. */
export function IncidentDetailView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const params = useParams();
  const raw = params["id"];
  const id = typeof raw === "string" ? raw : "";
  const rev = snap?.rev ?? -1;
  const [data, setData] = useState<DetailData | null>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!api || !id) return;
    let live = true;
    void (async () => {
      const [detail, session, pages, members, schedules, integrations] = await Promise.all([
        api.incidents.get(id),
        api.session.me(),
        api.statusPages.pages(),
        api.team.members(),
        api.oncall.schedules(),
        api.integrations.list(),
      ]);
      if (!live) return;
      if (!detail.ok) {
        setGone(true);
        return;
      }
      if (!session.ok || !pages.ok || !members.ok || !schedules.ok || !integrations.ok) return;
      setData({
        detail: detail.data,
        role: session.data.user.role,
        statusPage: pages.data.length > 0,
        directory: {
          schedules: schedules.data,
          members: members.data,
          integrations: integrations.data,
        },
        now: systemClock.now(),
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, id, rev]);

  if (gone) notFound();

  // §7.3 — the server render and the first client render both read a null snapshot.
  if (!snap || !data) return <DetailSkeleton />;

  const { detail, role, statusPage, directory, now, timeZone } = data;
  const inc = detail.incident;
  const m = detail.monitor;
  const state = detail.state;

  const votes = voteList(inc.votes);
  const regions = votes.map(([r]) => r);
  const failed = votes.filter(([, v]) => v !== "ok").map(([r]) => r);

  const ledger = [...detail.ledger].sort((a, b) => a.at - b.at);
  const down = ledger.filter((n) => n.kind === "down");

  const ackedBy =
    inc.ack_by == null ? "" : first(directory.members.find((u) => u.id === inc.ack_by)?.name);

  // 53 §8.6's `ui.evr = …` is a render-time mutation in the source; here it is derived.
  const chosen: RegionId | null =
    snap.ui.evr !== "" && failed.includes(snap.ui.evr) ? snap.ui.evr : (failed[0] ?? null);

  const acknowledge = (): void => {
    if (!api || !need(role, "member")) return;
    void (async () => {
      const result = await api.incidents.acknowledge(inc.id, "console");
      if (!result.ok) return;
      toast(DETAIL.ackToast, "ok");
    })();
  };

  const facts: readonly KeyValueRow[] = [
    [DETAIL.factStarted, dt(inc.started, timeZone, true)],
    [
      DETAIL.factDetected,
      <>
        {dt(inc.detected, timeZone, true)}{" "}
        <span className="lab">{DETAIL.after(dur(inc.detected - inc.started))}</span>
      </>,
    ],
    [
      DETAIL.factAcknowledged,
      inc.acked === undefined ? (
        DETAIL.notYet
      ) : (
        <>
          {dt(inc.acked, timeZone, true)}{" "}
          <span className="lab">{DETAIL.after(dur(inc.acked - inc.detected))}</span>
        </>
      ),
    ],
    [
      DETAIL.factResolved,
      inc.resolved === undefined ? DETAIL.notYet : dt(inc.resolved, timeZone, true),
    ],
    [
      inc.resolved === undefined ? DETAIL.factOpenFor : DETAIL.factLasted,
      inc.resolved === undefined ? (
        <LiveDuration since={inc.started} ssr={dur(now - inc.started)} />
      ) : (
        dur(inc.resolved - inc.started)
      ),
    ],
  ];

  const member = can(role, "member");

  return (
    <>
      <PageHead
        title={
          <>
            <Dot status={incidentDotStatus(inc)} /> {m.name} {causeWords(inc.cause)}
          </>
        }
        sub={
          <>
            <Tag status={state} />
            <Chip label={cap(inc.severity)} />
            <span className="mono">{inc.id}</span>
            {m.gone ? (
              <Chip label={DETAIL.monitorDeleted} />
            ) : (
              <Link href={monitorHref(m.id)}>{DETAIL.openTheMonitor}</Link>
            )}
          </>
        }
        actions={
          <>
            {state === "open" && member ? (
              <Button
                small
                kind="btn-f"
                icon="check"
                label={DETAIL.acknowledge}
                onClick={acknowledge}
              />
            ) : null}
            {statusPage && member ? (
              // The update dialog belongs to the Status pages slice; see deviations.md §45.
              <LinkButton small href={ROUTES.statusPages} label={DETAIL.postUpdate} />
            ) : null}
          </>
        }
      />

      <div className="cols">
        <Stack>
          <Card title={DETAIL.checkedFrom}>
            <div className="bb">
              {votes.length ? (
                <>
                  {votes.map(([r, v]) => (
                    <RegionRow
                      key={r}
                      region={r}
                      tone={v === "ok" ? "ok" : "bad"}
                      value={voteWords(v)}
                    >
                      {REGIONS[r]}
                    </RegionRow>
                  ))}
                  <Note style={{ marginTop: 12 }}>
                    {DETAIL.regionsNote(
                      failed.length,
                      regions.length,
                      Math.max(2, Math.floor(regions.length / 2) + 1),
                    )}
                  </Note>
                </>
              ) : (
                <p className="lab">
                  {inc.cause === "no_checkin"
                    ? DETAIL.noCheckinCause
                    : inc.cause === "slow"
                      ? DETAIL.slowCause
                      : cap(causeWords(inc.cause)) + "."}
                </p>
              )}
            </div>
          </Card>

          <Card title={DETAIL.probesSaw}>
            <div className="bb">
              <Evidence
                incident={inc}
                monitor={m}
                failed={failed}
                region={chosen}
                onRegion={(r) => consoleStore.setUi({ evr: r })}
              />
            </div>
          </Card>

          <Card title={DETAIL.timeline}>
            <div className="bb">
              <IncidentTimeline
                incident={inc}
                ledger={ledger}
                regions={regions}
                failed={failed}
                ackedBy={ackedBy}
                timeZone={timeZone}
              />
            </div>
          </Card>
        </Stack>

        <Stack>
          <Card title={DETAIL.facts}>
            <div className="bb">
              <KeyValue rows={facts} />
            </div>
          </Card>

          <Card title={DETAIL.escalation(detail.policy.name)}>
            <EscalationLadder
              incident={inc}
              lead={detail.lead}
              steps={detail.steps}
              sent={down}
              directory={directory}
              open={state === "open"}
              now={now}
              timeZone={timeZone}
            />
          </Card>

          {detail.siblings.length > 1 ? (
            <Card title={DETAIL.oneAlert(detail.siblings.length)}>
              <div className="bb">
                {detail.siblings.map((i) => (
                  // A two-column `.rg`: the source overrides the grid inline, with no class.
                  <div
                    key={i.id}
                    className="rg"
                    style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}
                  >
                    <Link href={incidentHref(i.id)}>{i.name}</Link>
                    <Tag status={incidentState(i)} />
                  </div>
                ))}
                <Note style={{ marginTop: 12 }}>{DETAIL.oneAlertNote}</Note>
              </div>
            </Card>
          ) : null}
        </Stack>
      </div>

      <WhoWasTold ledger={ledger} members={directory.members} timeZone={timeZone} />
    </>
  );
}
