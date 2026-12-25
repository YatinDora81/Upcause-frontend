"use client";

import type { ReactElement } from "react";
import { Button, Chip, Tile } from "@/components/kit";
import { Card, Note, Row } from "@/features/console/kit";
import type { Policy } from "@/lib/api/contracts";
import { CH_ICON } from "@/lib/constants/channels";
import { every } from "@/lib/format/number";
import { cap } from "@/lib/format/text";
import {
  ONCALL_COPY,
  afterSilence,
  describe,
  repeatLine,
  stepChannels,
  stepLabel,
  warningLine,
  type OncallLists,
} from "./oncall.copy";

export interface PolicyCardProps {
  readonly policy: Policy;
  readonly lists: OncallLists;
  /** `db.monitors.filter(m => m.policy === p.id || (p.default && !m.policy)).length`. */
  readonly used: number;
  readonly member: boolean;
  readonly onEdit: (policy: Policy) => void;
  readonly onDelete: (policy: Policy) => void;
}

/** 54 §10.3 — one card per policy: the step ladder, the warning route and the repeat line. */
export function PolicyCard({
  policy,
  lists,
  used,
  member,
  onEdit,
  onDelete,
}: PolicyCardProps): ReactElement {
  const critical = policy.steps.filter((s) => s.sev !== "warning");
  const warning = policy.steps.find((s) => s.sev === "warning");
  const targets = (step: { targets: Policy["steps"][number]["targets"] }): string =>
    step.targets.map((g) => describe(g, lists)).join("; ");

  return (
    <Card
      title={
        <>
          {policy.name}
          {policy.default ? (
            <>
              {" "}
              <Chip label={ONCALL_COPY.policies.defaultChip} />
            </>
          ) : null}
        </>
      }
      action={
        member ? (
          <Row>
            <Button small label={ONCALL_COPY.policies.edit} onClick={() => onEdit(policy)} />
            <Button
              small
              kind="btn-d"
              label={ONCALL_COPY.policies.del}
              onClick={() => onDelete(policy)}
            />
          </Row>
        ) : undefined
      }
    >
      <div className="bb stack">
        <ol className="pflow">
          {critical.map((step, i) => {
            const previous = critical[i - 1];
            return (
              <Tile as="li" key={i}>
                <p className="row sb">
                  <b>{stepLabel(i + 1)}</b>
                  <span className="lab">
                    {/* The timing label quotes the wait of the PREVIOUS step (54 §10.3). */}
                    {i && previous
                      ? afterSilence(every(previous.wait))
                      : ONCALL_COPY.policies.atOnce}
                  </span>
                </p>
                <p className="w">{cap(targets(step))}</p>
                <p className="row">
                  {stepChannels(step, lists.integrations).map((c) => (
                    <Chip key={c} label={cap(c)} icon={CH_ICON[c]} />
                  ))}
                </p>
              </Tile>
            );
          })}
        </ol>
        {warning === undefined ? null : <Note>{warningLine(targets(warning))}</Note>}
        <p className="lab">{repeatLine(policy.repeat, used)}</p>
      </div>
    </Card>
  );
}
