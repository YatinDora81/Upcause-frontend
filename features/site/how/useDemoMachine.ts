"use client";

import { useCallback, useEffect, useRef, useState, type RefCallback } from "react";
import { money } from "@/lib/format";
import { useAnnounce } from "@/lib/hooks/useAnnounce";
import { useMounted } from "@/lib/hooks/useMounted";
import { useRafLoop } from "@/lib/hooks/useRafLoop";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import {
  AT,
  AUTOPLAY_THRESHOLD,
  DEMO_REGIONS,
  FIX_AT,
  FIX_DUR,
  FIX_REDUCED,
  HOW_COPY,
  INSTANT_DUR,
  LAST_STEP,
  LOG_SENT,
  OPEN_STEP,
  PLAY_AT,
  PLAY_DUR,
  RATE,
  SENT_AT,
  TWEEN_MS,
  atOf,
  logAt,
  openFor,
  regionsAt,
  type LogRow,
  type RegionTones,
} from "./how.data";

export interface DemoMachine {
  /** `#app` — the IntersectionObserver target (30 §1.11 observes it, not the stage). */
  readonly appRef: RefCallback<HTMLDivElement>;
  /** `[data-bind="cost"]`, written from the rAF loop and never through React. */
  readonly costRef: RefCallback<HTMLParagraphElement>;
  /** `[data-bind="age"]`, same. */
  readonly ageRef: RefCallback<HTMLSpanElement>;
  /** The story step, 0…6. Drives `s1…s6`, `is-down`, the status pill, the tally and the log. */
  readonly step: number;
  /** The step **rail**, which `fix()` moves to 5 while the story is still on 4. */
  readonly marked: number;
  /** Bumped by every `mark()`, so re-marking the same step restarts its progress bar. */
  readonly nonce: number;
  /** `--dur` in ms, or `null` until the first `mark()` — the server emits no inline style. */
  readonly dur: number | null;
  readonly playing: boolean;
  readonly sent: boolean;
  readonly fixing: boolean;
  /** 30 §1.11 — the one-way "JS is alive, animations may run" flag on `#app`. */
  readonly go: boolean;
  readonly regions: RegionTones;
  readonly log: LogRow;
  readonly onToggle: () => void;
  /** 1-indexed, like the rail. */
  readonly onStep: (n: number) => void;
  readonly onFix: () => void;
}

interface Tween {
  readonly from: number;
  readonly to: number;
  readonly ms: number;
}

/** 30 §1.10 — the rollback recovers one region at a time, so the other two are left alone. */
const withOk = (tones: RegionTones, index: number): RegionTones => [
  index === 0 ? "ok" : tones[0],
  index === 1 ? "ok" : tones[1],
  index === 2 ? "ok" : tones[2],
];

/**
 * 30 §1 — the demo incident, as a hook.
 *
 * Four deliberate shapes:
 *
 * 1. **`elapsed` is a ref, never state.** It changes ~60×/s during a tween, so the two
 *    `[data-bind]` nodes are written straight through their refs, with the same "only if it
 *    changed" guard as the source's `put()`. React never re-renders for the counter, and
 *    because those nodes' JSX children are constant literals, nothing reconciles them back.
 * 2. **The rail and the story are separate.** `fix()` marks step 5 while `step` stays 4 for
 *    another 1700 ms, which is what keeps `.fix-go` hidden while `.fix-run` shows.
 * 3. **No bootstrap effect.** The source runs `jump(4)` on load; the initial state here
 *    already *is* `jump(4)`, and the one thing that call would add — `--dur:1ms` — cannot be
 *    observed while the stage is `.paused`, which it is at rest.
 * 4. **`reduce` is live, not a snapshot.** The source read `matchMedia(...).matches` once at
 *    script evaluation; `useReducedMotion()` is SSR-safe and re-renders on an OS change, which
 *    the porting plan in 30 calls a benign improvement.
 */
export function useDemoMachine(): DemoMachine {
  const reduce = useReducedMotion();
  const announce = useAnnounce();
  const go = useMounted();

  const appNode = useRef<HTMLDivElement | null>(null);
  const costNode = useRef<HTMLParagraphElement | null>(null);
  const ageNode = useRef<HTMLSpanElement | null>(null);

  const elapsed = useRef<number>(AT[OPEN_STEP]);
  const timers = useRef<number[]>([]);
  const tween = useRef<Tween>({ from: 0, to: 0, ms: 0 });
  const seen = useRef(false);
  // `useRafLoop`'s controls cannot be named from the frame they are created with, so the stop
  // handle is parked here and the frame uses it to end its own tween.
  const stopLoop = useRef<() => void>(() => {});

  const [step, setStep] = useState(OPEN_STEP);
  const [marked, setMarked] = useState(OPEN_STEP);
  const [nonce, setNonce] = useState(0);
  const [dur, setDur] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [sent, setSent] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [regions, setRegions] = useState<RegionTones>(() => regionsAt(OPEN_STEP));
  const [log, setLog] = useState<LogRow>(() => logAt(OPEN_STEP));

  const appRef = useCallback<RefCallback<HTMLDivElement>>((el) => {
    appNode.current = el;
  }, []);
  const costRef = useCallback<RefCallback<HTMLParagraphElement>>((el) => {
    costNode.current = el;
  }, []);
  const ageRef = useCallback<RefCallback<HTMLSpanElement>>((el) => {
    ageNode.current = el;
  }, []);

  const paint = useCallback(() => {
    const seconds = elapsed.current;
    const cost = costNode.current;
    const age = ageNode.current;
    const costText = money(seconds * RATE);
    const ageText = openFor(seconds);
    if (cost && cost.textContent !== costText) cost.textContent = costText;
    if (age && age.textContent !== ageText) age.textContent = ageText;
  }, []);

  const loop = useRafLoop((ms) => {
    const { from, to, ms: span } = tween.current;
    const p = span > 0 ? Math.min(1, Math.max(0, ms / span)) : 1;
    // Ease-out cubic, in JS rather than CSS: the tweened value is text, not a style.
    elapsed.current = from + (to - from) * (1 - Math.pow(1 - p, 3));
    paint();
    if (p >= 1) stopLoop.current();
  });

  useEffect(() => {
    stopLoop.current = loop.stop;
  }, [loop]);

  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    loop.stop();
  }, [loop]);

  const tweenTo = useCallback(
    (to: number, ms: number) => {
      loop.stop();
      if (reduce || !ms) {
        elapsed.current = to;
        paint();
        return;
      }
      tween.current = { from: elapsed.current, to, ms };
      loop.start();
    },
    [loop, paint, reduce],
  );

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const mark = useCallback((n: number, ms?: number) => {
    setMarked(n);
    setDur(ms || INSTANT_DUR);
    setNonce((v) => v + 1);
  }, []);

  const show = useCallback(
    (n: number, ms?: number) => {
      setStep(n);
      mark(n, ms);
      setRegions(regionsAt(n));
      setLog(logAt(n));
    },
    [mark],
  );

  const halt = useCallback(() => {
    clear();
    setFixing(false);
    setSent(false);
  }, [clear]);

  const jump = useCallback(
    (n: number) => {
      halt();
      setPlaying(false);
      elapsed.current = atOf(n);
      show(n);
      paint();
    },
    [halt, paint, show],
  );

  const play = useCallback(() => {
    halt();
    setPlaying(true);
    elapsed.current = 0;
    show(0);
    paint();
    later(PLAY_AT.step1, () => show(1, PLAY_DUR.step1));
    later(PLAY_AT.step2, () => {
      show(2, PLAY_DUR.step2);
      tweenTo(AT[2], TWEEN_MS.step2);
    });
    later(PLAY_AT.step3, () => {
      show(3, PLAY_DUR.step3);
      tweenTo(AT[3], TWEEN_MS.step3);
    });
    later(PLAY_AT.sent, () => {
      setSent(true);
      show(4, PLAY_DUR.alert);
      // After `show`, which has just written `LOG[4]`: the sent line overrides it for 2400 ms.
      setLog(LOG_SENT);
      tweenTo(SENT_AT, TWEEN_MS.sent);
    });
    later(PLAY_AT.opened, () => {
      setSent(false);
      setLog(logAt(4));
      tweenTo(AT[4], TWEEN_MS.opened);
    });
    later(PLAY_AT.rest, () => {
      setPlaying(false);
      announce(HOW_COPY.saidEscalated);
    });
  }, [announce, halt, later, paint, show, tweenTo]);

  const onFix = useCallback(() => {
    if (step !== OPEN_STEP || fixing || sent) return;
    halt();
    setPlaying(true);
    elapsed.current = AT[OPEN_STEP];
    paint();
    setFixing(true);
    mark(5, FIX_DUR.marked);
    DEMO_REGIONS.forEach((_, i) => {
      later(reduce ? FIX_REDUCED.region : FIX_AT.region + i * FIX_AT.stagger, () => {
        setRegions((tones) => withOk(tones, i));
      });
    });
    tweenTo(AT[5], TWEEN_MS.fix);
    later(reduce ? FIX_REDUCED.done : FIX_AT.done, () => {
      setFixing(false);
      elapsed.current = AT[5];
      show(5, FIX_DUR.settled);
      paint();
      announce(HOW_COPY.saidRolledBack);
    });
    later(reduce ? FIX_REDUCED.learn : FIX_AT.learn, () => {
      show(LAST_STEP);
      setPlaying(false);
    });
  }, [announce, fixing, halt, later, mark, paint, reduce, sent, show, step, tweenTo]);

  const onToggle = useCallback(() => {
    if (playing) jump(step);
    else play();
  }, [jump, play, playing, step]);

  const onStep = useCallback((n: number) => jump(n), [jump]);

  /**
   * 30 §1.11 — the one-shot autoplay. Written out rather than taken from `useIntersection`
   * because that hook reports intersection as state, and starting the timeline from an effect
   * body is exactly the cascading render the lint rule rejects. The source starts playback
   * from inside the observer callback, which is both faithful and the shape React wants.
   */
  useEffect(() => {
    const node = appNode.current;
    if (reduce || seen.current || !node || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (seen.current || !last?.isIntersecting) return;
        seen.current = true;
        io.disconnect();
        play();
      },
      { threshold: AUTOPLAY_THRESHOLD },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [play, reduce]);

  useEffect(() => clear, [clear]);

  return {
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
  };
}
