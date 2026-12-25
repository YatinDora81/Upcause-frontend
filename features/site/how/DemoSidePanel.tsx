import type { ReactElement, Ref } from "react";
import { Button, Chip, Spinner } from "@/components/kit";
import { DEMO_IDS, HOW_COPY } from "./how.data";

export interface DemoSidePanelProps {
  /** `[data-bind="cost"]` — written from the rAF loop, never re-rendered (30 §1.4). */
  readonly costRef: Ref<HTMLParagraphElement>;
  /** `[data-bind="age"]` — same. */
  readonly ageRef: Ref<HTMLSpanElement>;
  readonly onFix: () => void;
}

/**
 * 21 §1.9 — the incident panel. All three cards (`p-empty`, `p-susp`, `p-inc`) and all six
 * fix-flow states ship in the DOM at once; `#app`'s `s1…s6 / sent / fixing` classes decide
 * which one is `display`-ed, so nothing here is conditional.
 *
 * The two seeded numbers are the hydration contract (§7.3): `$1,240.00` and `6 min 12 s` are
 * the values at step 4, and the machine only overwrites them after mount. They stay constant
 * JSX children so React never reconciles them back.
 */
export function DemoSidePanel({ costRef, ageRef, onFix }: DemoSidePanelProps): ReactElement {
  return (
    <aside className="side" aria-label={HOW_COPY.incident}>
      <div className="p-empty">
        <strong>{HOW_COPY.emptyTitle}</strong>
        <span>{HOW_COPY.emptyBody}</span>
      </div>
      <div className="p-susp">
        <Spinner />
        <strong>{HOW_COPY.suspTitle}</strong>
        <span>{HOW_COPY.suspBody}</span>
      </div>
      <div className="p-inc">
        <div className="inc-head">
          <span className="inc-id">
            {HOW_COPY.incidentIdLabel}
            <span className="mono">{HOW_COPY.incidentId}</span>
          </span>
          <span className="lab">
            <span className="open-only">
              {HOW_COPY.openFor}
              <span data-bind="age" ref={ageRef}>
                {HOW_COPY.ageSeed}
              </span>
            </span>
            <span className="done-only">{HOW_COPY.resolvedIn}</span>
          </span>
        </div>

        <div className="ans">
          <p className="ans-l">{HOW_COPY.whyLabel}</p>
          <p className="ans-w why-wait">
            <Spinner />
            {HOW_COPY.whyWait}
          </p>
          <div className="why-done">
            <p className="ans-big">
              {HOW_COPY.whyDoneBefore}
              <span className="mono">{HOW_COPY.whyDoneDeploy}</span>
              {HOW_COPY.whyDoneAfter}
            </p>
            <p className="ev">
              {HOW_COPY.evidence.map((item) => (
                <Chip key={item} label={item} />
              ))}
            </p>
          </div>
        </div>

        <div className="ans">
          <p className="ans-l">
            <span className="open-only">{HOW_COPY.costLabelOpen}</span>
            <span className="done-only">{HOW_COPY.costLabelDone}</span>
          </p>
          <p className="cost-n" data-bind="cost" ref={costRef}>
            {HOW_COPY.costSeed}
          </p>
          <p className="ans-s">
            <span className="open-only">{HOW_COPY.costNoteOpen}</span>
            <span className="done-only">{HOW_COPY.costNoteDone}</span>
          </p>
        </div>

        <div className="ans">
          <p className="ans-l">{HOW_COPY.fixLabel}</p>
          <p className="ans-w fix-wait">{HOW_COPY.fixWait}</p>
          <p className="ans-w fix-sent">{HOW_COPY.fixSent}</p>
          <div className="fix-go">
            <Button
              id={DEMO_IDS.fix}
              kind="btn-f"
              small
              pulse
              label={HOW_COPY.fixCta}
              onClick={onFix}
            />
            <span className="ans-s">{HOW_COPY.fixCaption}</span>
          </div>
          <p className="ans-w fix-run">
            <Spinner />
            {HOW_COPY.fixRun}
          </p>
          <div className="fix-done">
            <p className="ans-big">
              {/* `ok` is reused here as a text colour, not a status tag (21 §1.9). */}
              <span className="ok">{HOW_COPY.fixDoneLead}</span>
              {HOW_COPY.fixDoneMiddle}
              <span className="mono">{HOW_COPY.fixDoneBuild}</span>
              {HOW_COPY.fixDoneTail}
            </p>
            <p className="pm-row">
              <Chip label={HOW_COPY.draft} />
              {HOW_COPY.postmortem}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
