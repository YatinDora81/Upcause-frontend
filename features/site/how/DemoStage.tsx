"use client";

import type { ReactElement } from "react";
import { Button, Tile } from "@/components/kit";
import { vars } from "@/lib/css-vars";
import { cx } from "@/lib/cx";
import { DemoMonitorCard } from "./DemoMonitorCard";
import { DemoSidePanel } from "./DemoSidePanel";
import { DemoSteps } from "./DemoSteps";
import { DEMO_IDS, HOW_COPY, isDownAt, statusAt, tallyAt, tallyToneAt } from "./how.data";
import { useDemoMachine } from "./useDemoMachine";

/** 30 §1.7 — the `s1…s6` ladder is cumulative: `s4` always implies `s1 s2 s3`. */
const LADDER = [1, 2, 3, 4, 5, 6] as const;

/**
 * 21 §1.3 / 30 §1 — the demo window. **The only client component in `#how`**, because every
 * part of it moves: an IntersectionObserver starts the one-shot playback, five timers walk the
 * story, a rAF loop tweens the cost, and two buttons scrub it.
 *
 * The server output is the source's pre-script markup, byte for byte (§7.3): `#demo` is
 * `stage is-down paused body`, `#app` is `app demo s1 s2 s3 s4` with no `go`, the rail sits on
 * step 4 with `aria-current="step"`, and there is no inline `--dur`. Rendering any other
 * initial state is a hydration mismatch, so none of this is derived from a measurement.
 *
 * `#toggle` is server-rendered with its paused label; `html:not(.js) #toggle{display:none}`
 * already hides it when scripting is off, and the boot script adds `js` before first paint.
 */
export function DemoStage(): ReactElement {
  // Destructured, not held as one object: the refs rule cannot see into a custom hook's
  // return value and treats every member access on it as a ref read.
  const {
    appRef,
    costRef,
    ageRef,
    step,
    marked,
    nonce,
    dur,
    playing,
    sent,
    fixing,
    go,
    regions,
    log,
    onToggle,
    onStep,
    onFix,
  } = useDemoMachine();

  const reached = LADDER.filter((n) => step >= n)
    .map((n) => `s${n}`)
    .join(" ");

  return (
    <div
      id={DEMO_IDS.stage}
      className={cx("stage", isDownAt(step) && "is-down", !playing && "paused", "body")}
      style={dur === null ? undefined : vars({ "--dur": `${dur}ms` })}
    >
      <Tile className="win">
        <DemoSteps marked={marked} nonce={nonce} onStep={onStep} />
        <div
          id={DEMO_IDS.app}
          ref={appRef}
          className={cx("app demo", reached, fixing && "fixing", sent && "sent", go && "go")}
        >
          <DemoMonitorCard
            status={statusAt(step)}
            regions={regions}
            tally={tallyAt(step)}
            tallyTone={tallyToneAt(step)}
            log={log}
          />
          <DemoSidePanel costRef={costRef} ageRef={ageRef} onFix={onFix} />
        </div>
      </Tile>

      {/* `.demo-bar` is a layout class; the primitive-class rule's `\bbar\b` matches across
          the hyphen, which is the false positive disabled here. */}
      {/* eslint-disable-next-line no-restricted-syntax */}
      <div className="demo-bar">
        <Button
          id={DEMO_IDS.toggle}
          kind="btn-t"
          small
          label={playing ? HOW_COPY.pause : HOW_COPY.replay}
          onClick={onToggle}
        />
        <p className="lab">{HOW_COPY.barNote}</p>
      </div>
    </div>
  );
}
