import type { ReactElement } from "react";
import { Button } from "@/components/kit";
import { Row } from "@/features/console/kit";
import type { AssistantPlan } from "@/lib/api/contracts";
import { ASSISTANT_COPY as COPY } from "./assistant.copy";

export interface PlanBlockProps {
  readonly plan: AssistantPlan;
  /** Present only once Confirm has run; one boolean per call, in order. */
  readonly done?: readonly boolean[];
  readonly onConfirm: () => void;
  readonly onDismiss: () => void;
}

/**
 * 55 §B.2 — `.planc`: what the assistant *would* do, before it does any of it.
 *
 * The confirm row and the result badges are mutually exclusive — badges iff `done` exists,
 * the row iff it does not.
 */
export function PlanBlock({ plan, done, onConfirm, onDismiss }: PlanBlockProps): ReactElement {
  return (
    <div className="planc">
      <b>{plan.summary}</b>
      <ul className="plan">
        {plan.calls.map((call, k) => (
          <li key={`${call.method} ${call.path} ${String(k)}`}>
            <code>
              {call.method} {call.path}
            </code>
            <span className="lab">{call.why}</span>
            {done === undefined ? null : done[k] === true ? (
              <span className="ok">{COPY.done}</span>
            ) : (
              <span className="bad">{COPY.refused}</span>
            )}
          </li>
        ))}
      </ul>
      {done === undefined ? (
        <Row as="p">
          {/* `B()` writes `btn-s` on every console button, so both of these are small. */}
          <Button kind="btn-f" small label={COPY.confirm} onClick={onConfirm} />
          <Button kind="btn-t" small label={COPY.dismiss} onClick={onDismiss} />
          <span className="lab">{COPY.reassurance}</span>
        </Row>
      ) : null}
    </div>
  );
}
