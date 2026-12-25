"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { systemClock } from "@/lib/clock";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import {
  CLOCK_COPY,
  CLOCK_IDS,
  POLL_MS,
  PLACEHOLDER_DIGIT,
  PLACEHOLDER_TIME,
  TICK,
  countdownToNight,
  nightSentence,
} from "./clock";

/**
 * 23 §5.2 / 31 §1 — the countdown to the visitor's next 3:01 a.m.
 *
 * Client, and it has to be: the target instant is 03:01 in the **visitor's** zone, and the
 * `#now-time` label is their locale's. Neither is knowable on the server, so the server emits
 * the pre-script state — six `0`s, the literal word `late`, an empty `#clock-sr` — and nothing
 * is written until after mount (31 §1.6). Rendering anything else is a hydration error.
 *
 * Not behind `next/dynamic`: those six `0`s are the hydration contract (§7.1.7).
 *
 * Every write is imperative, through refs. Six digits at 2 Hz through React state would be
 * ~170 renders a minute on the page strangers load, and `.tick` cannot be restarted
 * declaratively — the remove / forced reflow / add sequence is the only way (31 §1.3 rule 5).
 * The per-digit `textContent` diff is what makes the animation fire on the digits that
 * actually changed rather than on all six.
 */
export function NightClock(): ReactElement {
  const clock = useRef<HTMLDivElement>(null);
  const now = useRef<HTMLElement>(null);
  const sr = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const face = clock.current;
    const nowEl = now.current;
    const srEl = sr.current;
    if (face === null || nowEl === null || srEl === null) return;

    const tiles = face.querySelectorAll<HTMLSpanElement>("i span");
    // `toLocaleTimeString([])`, minus the banned member (§1.4). `undefined` is the same
    // "whatever the visitor's browser says" the source asks for, and it is safe here only
    // because this never runs during render or on the server.
    const label = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
    let ready = false;

    const draw = (): void => {
      const at = systemClock.now();
      const left = countdownToNight(at);

      tiles.forEach((tile, i) => {
        const digit = left.digits[i];
        if (digit === undefined || tile.textContent === digit) return;
        tile.textContent = digit;
        if (ready && !reduce) {
          tile.classList.remove(TICK);
          void tile.offsetWidth;
          tile.classList.add(TICK);
        }
      });

      const text = label.format(at);
      if (nowEl.textContent !== text) {
        nowEl.textContent = text;
        srEl.textContent = nightSentence(left);
      }
      ready = true;
    };

    draw();
    const id = window.setInterval(draw, POLL_MS);
    return () => window.clearInterval(id);
  }, [reduce]);

  return (
    <>
      <p className="end-now">
        {CLOCK_COPY.before}
        <b id={CLOCK_IDS.now} ref={now}>
          {PLACEHOLDER_TIME}
        </b>
        {CLOCK_COPY.after}
      </p>
      {/* 31 §1.5 — no `role`, no `aria-live`: it is text a screen reader meets while reading,
          not an announcement every minute. The six tiles are hidden from it entirely. */}
      <p className="sr" id={CLOCK_IDS.sr} ref={sr} />
      <div className="clock" id={CLOCK_IDS.clock} aria-hidden="true" ref={clock}>
        <span className="cg">
          <i>
            <span>{PLACEHOLDER_DIGIT}</span>
          </i>
          <i>
            <span>{PLACEHOLDER_DIGIT}</span>
          </i>
          <small>{CLOCK_COPY.hours}</small>
        </span>
        <b>:</b>
        <span className="cg">
          <i>
            <span>{PLACEHOLDER_DIGIT}</span>
          </i>
          <i>
            <span>{PLACEHOLDER_DIGIT}</span>
          </i>
          <small>{CLOCK_COPY.minutes}</small>
        </span>
        <b>:</b>
        <span className="cg">
          <i>
            <span>{PLACEHOLDER_DIGIT}</span>
          </i>
          <i>
            <span>{PLACEHOLDER_DIGIT}</span>
          </i>
          <small>{CLOCK_COPY.seconds}</small>
        </span>
      </div>
    </>
  );
}
