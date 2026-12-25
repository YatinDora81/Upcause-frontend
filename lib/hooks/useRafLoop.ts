"use client";

import { useEffect, useMemo, useRef } from "react";

export interface RafLoop {
  /** (Re)starts the loop and resets elapsed time to 0. */
  readonly start: () => void;
  readonly stop: () => void;
  readonly isRunning: () => boolean;
}

/**
 * A `requestAnimationFrame` loop whose frame callback receives milliseconds since `start()`.
 *
 * The marketing simulators drive `className`, `textContent` and `style.setProperty` imperatively
 * from inside the frame — do not route per-frame values through React state (31 §…).
 */
export function useRafLoop(frame: (elapsedMs: number) => void): RafLoop {
  const saved = useRef(frame);
  const raf = useRef(0);
  const t0 = useRef(0);

  useEffect(() => {
    saved.current = frame;
  }, [frame]);

  const controls = useMemo<RafLoop>(() => {
    const step = (t: number): void => {
      saved.current(t - t0.current);
      if (raf.current) raf.current = requestAnimationFrame(step);
    };
    return {
      start: () => {
        if (raf.current) cancelAnimationFrame(raf.current);
        t0.current = performance.now();
        raf.current = requestAnimationFrame(step);
      },
      stop: () => {
        if (raf.current) cancelAnimationFrame(raf.current);
        raf.current = 0;
      },
      isRunning: () => raf.current !== 0,
    };
  }, []);

  useEffect(() => () => controls.stop(), [controls]);

  return controls;
}
