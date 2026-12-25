import type { ReactElement } from "react";
import { Chip } from "@/components/kit";
import { Card, Table, type Column } from "@/features/console/kit";
import type { Notification, TeamMember } from "@/lib/api/contracts";
import { CH_ICON } from "@/lib/constants/channels";
import { cap } from "@/lib/format/text";
import { hms } from "@/lib/format/time";
import { DETAIL, LEDGER } from "./incidents.copy";

export interface WhoWasToldProps {
  /** Every ledger row for this alert group, oldest first. */
  readonly ledger: readonly Notification[];
  readonly members: readonly TeamMember[];
  readonly timeZone: string;
}

/** 53 §8.5 — the full-width card below `.cols`: one row per address the alert reached. */
export function WhoWasTold({ ledger, members, timeZone }: WhoWasToldProps): ReactElement {
  const columns: readonly Column<Notification>[] = [
    {
      header: LEDGER.colWhen,
      cell: (n) => <span className="mono">{hms(n.at, timeZone)}</span>,
    },
    {
      header: LEDGER.colWho,
      cell: (n) => (
        <>
          <b>
            {n.user === undefined
              ? n.hint
              : (members.find((m) => m.id === n.user)?.name ?? LEDGER.removedPerson)}
          </b>
          {n.user === undefined ? null : (
            <>
              {" "}
              <span className="lab">{n.hint}</span>
            </>
          )}
        </>
      ),
    },
    {
      header: LEDGER.colHow,
      cell: (n) => (
        <>
          <Chip label={cap(n.channel)} icon={CH_ICON[n.channel]} />
          {n.provider ? (
            <>
              {" "}
              <span className="lab">{n.provider}</span>
            </>
          ) : null}
        </>
      ),
    },
    {
      header: LEDGER.colAbout,
      cell: (n) => (n.kind === "up" ? LEDGER.theRecovery : LEDGER.theOutage),
      className: "hide-s",
    },
    {
      // A warning route has no step number, so the source prints the literal word instead.
      header: LEDGER.colStep,
      cell: (n) => (n.kind === "up" ? "" : n.step || LEDGER.warningStep),
      className: "hide-s",
    },
    {
      header: LEDGER.colOutcome,
      cell: (n) =>
        n.status === "sent" ? (
          <>
            <span className="ok">{LEDGER.accepted}</span>{" "}
            <span className="lab">{LEDGER.inSeconds(((n.sent_at - n.at) / 1000).toFixed(1))}</span>
          </>
        ) : (
          <b>
            {cap(n.status)}
            {n.reason ? ": " + n.reason : ""}
          </b>
        ),
    },
  ];

  return (
    <Card title={DETAIL.whoWasTold}>
      <Table
        columns={columns}
        rows={ledger}
        rowKey={(n) => n.id}
        empty={{ text: DETAIL.nobodyTold }}
      />
    </Card>
  );
}
