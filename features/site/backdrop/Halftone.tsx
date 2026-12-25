"use client";

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { HZ_NOTE, buildHorizon } from "./horizon";

export interface HalftoneProps {
  /** `data-spike` — the outage's x as a share of the width. Specified, currently unused. */
  readonly spike?: number;
  /** `data-mark` — the dashed mark's x as a share of the width. */
  readonly mark?: number;
  /** `.hz-note`'s contents. Omitted ⇒ no note element at all. */
  readonly note?: ReactNode;
}

/**
 * 32 §2 / 32 §5.2 — one halftone horizon.
 *
 * Client, for a `ResizeObserver` and five `setAttribute` calls. The shell — the box, the
 * `<svg>`, the five paths in painting order and the note — is declarative; the `d` strings are
 * not. They are tens of kilobytes and are rewritten on every resize frame, so they are written
 * straight onto the nodes and never pass through React state.
 *
 * The first draw is the `ResizeObserver`'s own initial callback, which is why there is no
 * explicit `draw()` in that branch. Resizes are coalesced into one frame. There is no scroll
 * handler, no timer and no theme listener: the colours are CSS, so a theme flip is free.
 *
 * Every pixel of it is decoration — `aria-hidden`, `pointer-events:none` and `position:absolute`
 * in CSS, so it cannot be reached, cannot be focused and cannot move anything.
 */
export function Halftone({ spike = 0, mark = 0, note }: HalftoneProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    const svg = art.current;
    if (el === null || svg === null) return;

    const [ink, line, hot, stem, ring] = svg.querySelectorAll<SVGPathElement>("path");
    let frame = 0;

    const draw = (): void => {
      const out = buildHorizon({
        width: el.clientWidth,
        height: el.clientHeight,
        spike,
        mark,
        noteWidth: tag.current?.offsetWidth ?? 0,
      });
      if (out === null) return;

      ink?.setAttribute("d", out.ink);
      line?.setAttribute("d", out.line);
      hot?.setAttribute("d", out.hot);
      if (out.mark !== "") stem?.setAttribute("d", out.mark);
      if (out.ring !== "") ring?.setAttribute("d", out.ring);

      const label = tag.current;
      if (label === null || out.note === null) return;
      // The note is `display:none` until `.on`, so it measures 0 on the first pass. Flipping
      // `on` re-runs this effect, and the new observer's initial callback redraws it placed.
      if (!on) setOn(true);
      label.style.left = `${out.note.left}px`;
      label.style.top = `${out.note.top}px`;
    };

    const soon = (): void => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    };

    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(soon);
    if (sizes === null) {
      draw();
      window.addEventListener("resize", soon);
    } else {
      sizes.observe(el);
    }

    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      sizes?.disconnect();
      window.removeEventListener("resize", soon);
    };
  }, [spike, mark, on]);

  return (
    <div className={cx("hz", on && "on")} aria-hidden="true" ref={box}>
      <svg ref={art}>
        <path className="hz-ink" />
        <path className="hz-line" />
        <path className="hz-hot" />
        <path className="hz-mark" />
        <path className="hz-ring" />
      </svg>
      {note === undefined ? null : (
        <span className={HZ_NOTE} ref={tag}>
          {note}
        </span>
      )}
    </div>
  );
}
