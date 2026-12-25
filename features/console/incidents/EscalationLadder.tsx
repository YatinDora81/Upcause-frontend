import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import { Chip, Tile } from "@/components/kit";
import { LiveDuration, Row, Stack } from "@/features/console/kit";
import type { Incident, Notification, PolicyStep } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { CH_ICON } from "@/lib/constants/channels";
import { ackHref } from "@/lib/constants/routes";
import { every } from "@/lib/format/number";
import { cap, first } from "@/lib/format/text";
import { dur, hms } from "@/lib/format/time";
import { DETAIL, LADDER, describeTarget, type TargetDirectory } from "./incidents.copy";

export interface EscalationLadderProps {
  readonly incident: Incident;
  /** `grp.find(i => i.lead) || inc` — the incident that owns the group's ledger. */
  readonly lead: Incident;
  readonly steps: readonly PolicyStep[];
  /** The group's `kind === "down"` ledger rows, oldest first. */
  readonly sent: readonly Notification[];
  readonly directory: TargetDirectory;
  /** `istate(inc) === "open"` — gates the one-tap link under the ladder. */
  readonly open: boolean;
  readonly now: Ms;
  readonly timeZone: string;
}

const unique = <T,>(xs: readonly T[]): T[] => [...new Set(xs)];

/** 53 §8.4 — `card("Escalation: " + pol.name)`'s body: `ol.esc` plus the one-tap link. */
export function EscalationLadder({
  incident,
  lead,
  steps,
  sent,
  directory,
  open,
  now,
  timeZone,
}: EscalationLadderProps): ReactElement {
  const warn = incident.severity === "warning";
  // The highest step the ledger actually reached; -1 when nothing was ever sent.
  const cur = sent.reduce((mx, n) => Math.max(mx, n.step), -1);

  const tiles = steps.map((step, i) => {
    const no = warn ? 0 : i + 1;
    const rows = sent.filter((n) => n.step === no);

    let cls = "idle";
    let line: ReactNode = LADDER.notReached;

    if (rows.length) {
      const at = hms(rows[0]?.at ?? 0, timeZone);
      cls = "done";
      line = no === cur ? LADDER.toldAt(at) : LADDER.toldAtNoAnswer(at);
      if (no === cur && lead.acked !== undefined) {
        cls = "hit";
        line = LADDER.acknowledgedAt(hms(lead.acked, timeZone));
      } else if (no === cur && lead.resolved === undefined) {
        cls = "ring";
        line = LADDER.waiting;
      }
    } else if (lead.acked !== undefined || lead.resolved !== undefined) {
      cls = "off";
      line = LADDER.neverRan;
    } else if (lead.step !== undefined && lead.stepAt !== undefined && i === lead.step + 1) {
      const until = lead.stepAt + (steps[lead.step]?.wait ?? 0) * 1000;
      line = (
        <>
          {LADDER.runsInBefore}
          <b>
            <LiveDuration until={until} ssr={dur(Math.max(0, until - now))} />
          </b>
          {LADDER.runsInAfter}
        </>
      );
    }

    const names = rows.length
      ? unique(
          rows.map((n) =>
            n.user === undefined
              ? n.hint
              : first(directory.members.find((m) => m.id === n.user)?.name),
          ),
        ).join(", ")
      : step.targets.map((t) => describeTarget(t, directory)).join("; ");

    return (
      <Tile as="li" key={i} className={cls}>
        <Row as="p" between>
          <b>{warn ? LADDER.warningRoute : LADDER.step(no)}</b>
          <span className="lab">
            {i ? LADDER.afterSilence(every(steps[i - 1]?.wait ?? 0)) : LADDER.atOnce}
          </span>
        </Row>
        <p>{cap(names)}</p>
        {rows.length ? (
          <Row as="p">
            {unique(rows.map((n) => n.channel)).map((c) => (
              <Chip key={c} label={cap(c)} icon={CH_ICON[c]} />
            ))}
          </Row>
        ) : null}
        <p className="lab st">{line}</p>
      </Tile>
    );
  });

  return (
    <Stack className="bb">
      <ol className="esc">
        {tiles.length ? (
          tiles
        ) : (
          // The severity is deliberately NOT capitalised here (53 §8.4).
          <li className="lab">{DETAIL.noRoute(incident.severity)}</li>
        )}
      </ol>
      {open ? (
        <Link className="lab" href={ackHref(incident.id)}>
          {DETAIL.oneTap}
        </Link>
      ) : null}
    </Stack>
  );
}
