"use client";

import { useState, type ReactElement } from "react";
import { Button } from "@/components/kit";
import { FakeButton } from "@/features/site/kit";
import { cx } from "@/lib/cx";
import { useAnnounce } from "@/lib/hooks/useAnnounce";
import { PLAN, PLATFORM_IDS } from "./platform.data";

/**
 * 31 §5.3 — "Confirm". `#plan` gains `.done`, which hides `.plan-go` and reveals `.plan-done`.
 *
 * Client, for the same two reasons as `StatusPageDraft`: a click handler and one announcement,
 * re-sent on every press. Unlike the status page there is nothing heavy inside, so the whole
 * chat lives here rather than arriving as `children`.
 *
 * The announced sentence is deliberately not the visible one — the source says "Monitor
 * created", the card says "Created".
 */
export function PlanChat(): ReactElement {
  const announce = useAnnounce();
  const [done, setDone] = useState(false);

  const confirm = (): void => {
    setDone(true);
    announce(PLAN.announce);
  };

  return (
    <div id={PLATFORM_IDS.plan} className={cx("chat", done && "done")}>
      <p className="bub me">{PLAN.ask}</p>
      <div className="bub bot">
        <p>{PLAN.reply}</p>
        <ul className="plan">
          {PLAN.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
        <p className="acts plan-go">
          <Button
            id={PLATFORM_IDS.planOk}
            kind="btn-f"
            small
            label={PLAN.confirm}
            onClick={confirm}
          />
          <FakeButton label={PLAN.edit} small />
        </p>
        {/* `.plan-done` carries no `.acts`, unlike the draft's confirmation row. */}
        <p className="plan-done ok">{PLAN.done}</p>
      </div>
    </div>
  );
}
