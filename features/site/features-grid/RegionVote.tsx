"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { Tile } from "@/components/kit";
import { cx } from "@/lib/cx";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import {
  BEAMS,
  CASES,
  INITIAL_CASE,
  VOTE_AT,
  VOTE_COPY,
  VOTE_REGIONS,
  VOTE_SEG,
  type VoteCase,
  type VoteRow,
} from "./vote.data";

/** The vote is a fixed triple, so literal indices keep every row lookup total. */
const CELLS = [0, 1, 2] as const;

interface Frame {
  readonly rows: readonly [VoteRow, VoteRow, VoteRow];
  readonly verdict: string;
}

const settled = (c: VoteCase): Frame => ({ rows: c.rows, verdict: c.verdict });

const asking: VoteRow = ["wait", VOTE_COPY.checking];
const queued: VoteRow = ["idle", VOTE_COPY.waiting];

/**
 * 22 §3.3 / 30 §3 — card 1, "Is it really down?".
 *
 * Client: three buttons with `onClick` and a timed settle. The server renders
 * `showCase(2, false)` — case index 2, fully settled, `aria-pressed="true"` on the third
 * button — because that is what the source's load-time call left on screen (§7.3).
 *
 * Every frame is written from the click handler or from a timer callback, never from the
 * effect body. The effect owns only the schedule, and its cleanup is the cancellation the
 * source got from its monotonic `run` counter.
 */
export function RegionVote(): ReactElement {
  /** A fresh object per pick, so re-picking the live case restarts the run, as the source did. */
  const [picked, setPicked] = useState({ index: INITIAL_CASE, animate: false });
  const [frame, setFrame] = useState<Frame>(() => settled(CASES[INITIAL_CASE]));
  const reduce = useReducedMotion();
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const ids = timers.current;
    if (picked.animate) {
      const c = CASES[picked.index];
      if (c !== undefined) {
        const at = (ms: number, next: Frame): void => {
          ids.push(window.setTimeout(() => setFrame(next), ms));
        };
        at(VOTE_AT.firstRow, { rows: c.confirm ? [c.rows[0], asking, asking] : c.rows, verdict: "" });
        if (c.confirm) {
          at(VOTE_AT.secondRow, { rows: [c.rows[0], c.rows[1], asking], verdict: "" });
          at(VOTE_AT.thirdRow, { rows: c.rows, verdict: "" });
        }
        at(c.confirm ? VOTE_AT.verdictConfirmed : VOTE_AT.verdictAlone, settled(c));
      }
    }
    return () => {
      ids.forEach(window.clearTimeout);
      ids.length = 0;
    };
  }, [picked]);

  const pick = (index: number): void => {
    const c = CASES[index];
    if (c === undefined) return;
    if (reduce) {
      setFrame(settled(c));
      setPicked({ index, animate: false });
      return;
    }
    setFrame({ rows: [asking, queued, queued], verdict: "" });
    setPicked({ index, animate: true });
  };

  return (
    <Tile className="ui">
      <div className={VOTE_SEG} role="group" aria-label={VOTE_COPY.chooseLabel}>
        {CASES.map((c, i) => (
          <button
            key={c.label}
            type="button"
            aria-pressed={i === picked.index}
            onClick={() => pick(i)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="beams">
        {CELLS.map((k) => (
          <div className="bn" key={VOTE_REGIONS[k]}>
            <b>{VOTE_REGIONS[k]}</b>
            <span className={cx("res", frame.rows[k][0])}>{frame.rows[k][1]}</span>
          </div>
        ))}
        {/* `.bl path` carries the bare tone and no base class — the source set it with
            `setAttribute("class", tone)`, and `.bl path` already styles all three. */}
        <svg className="bl" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {CELLS.map((k) => (
            <path key={k} className={frame.rows[k][0]} d={BEAMS[k]} />
          ))}
        </svg>
        <div className="bt">
          <span className="lab">{VOTE_COPY.targetLabel}</span>
          <b>{VOTE_COPY.target}</b>
        </div>
      </div>
      <p className="verdict" aria-live="polite">
        {frame.verdict}
      </p>
    </Tile>
  );
}
