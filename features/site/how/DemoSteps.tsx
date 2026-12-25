import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { HOW_COPY, STEPS } from "./how.data";

export interface DemoStepsProps {
  /** The rail position, 1…6, or 0 during the "all passing" pre-roll when nothing is marked. */
  readonly marked: number;
  /** Bumped by every `mark()` call — see the `.prog` key below. */
  readonly nonce: number;
  readonly onStep: (n: number) => void;
}

/**
 * 21 §1.4 — the six moments. Real `<button>`s, so Enter and Space scrub to a step for free;
 * the source adds no keyboard handling beyond native activation.
 */
export function DemoSteps({ marked, nonce, onStep }: DemoStepsProps): ReactElement {
  return (
    <ol className="steps" aria-label={HOW_COPY.stepsLabel}>
      {STEPS.map((item, i) => {
        const n = i + 1;
        const now = n === marked;
        return (
          <li key={item.title}>
            <button
              type="button"
              className={cx("step", n < marked && "past", now && "now")}
              aria-current={now ? "step" : undefined}
              onClick={() => onStep(n)}
            >
              {/* Re-keyed on every mark, so React replaces the node and the CSS `prog`
                  animation restarts with the new `--dur`. This is the port of the source's
                  `void b.offsetWidth` forced reflow (30 §1.6); re-rendering a class alone
                  would not restart a running animation. */}
              <i className="prog" key={nonce} />
              <span className="sn">{item.time}</span>
              <span className="stt">{item.title}</span>
              <span className="sd">{item.desc}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
