"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CauseCode, MonitorInput, ProbeOutcome, RegionId } from "@/lib/api/contracts";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { useApi } from "@/lib/store/useConsole";
import { PROBE_DELAY_MS } from "./monitors.copy";

export type ProbePhase = "idle" | "testing" | "failed";

export interface ProbeState {
  readonly phase: ProbePhase;
  /** `m.regions[0]`, or "" for a monitor with no region of its own. */
  readonly region: RegionId | "";
  /** Set in the `failed` phase only. */
  readonly cause: "" | CauseCode;
}

export interface ProbeTest {
  readonly state: ProbeState;
  /** 53 §5.3 — show "Testing from …", wait, then pass the outcome on or go to `failed`. */
  readonly start: (input: MonitorInput) => void;
  readonly reset: () => void;
}

export interface ProbeHandlers {
  readonly onPass: (input: MonitorInput, outcome: ProbeOutcome) => void;
  /** 53 §5.3 step 6 — the caller stashes the input so "Save anyway" can still reach it. */
  readonly onFail: (input: MonitorInput, outcome: ProbeOutcome) => void;
}

const IDLE: ProbeState = { phase: "idle", region: "", cause: "" };

/**
 * 53 §5.3 as a state machine: `idle → testing → failed`, with the timer in a ref and
 * `if (!dlg.open) return` replaced by unmount cleanup — closing the dialog unmounts the form,
 * which clears the timer and drops the result on the floor exactly as the source did.
 */
export function useProbeTest(handlers: ProbeHandlers): ProbeTest {
  const api = useApi();
  const reduced = useReducedMotion();
  const [state, setState] = useState<ProbeState>(IDLE);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(true);
  const latest = useRef(handlers);

  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
  }, []);

  const start = useCallback(
    (input: MonitorInput): void => {
      if (!api) return;
      setState({ phase: "testing", region: input.regions[0] ?? "", cause: "" });
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(
        () => {
          timer.current = null;
          void (async () => {
            const result = await api.monitors.probe(input);
            if (!live.current || !result.ok) return;
            if (result.data.ok) {
              setState(IDLE);
              latest.current.onPass(input, result.data);
              return;
            }
            setState({ phase: "failed", region: result.data.region, cause: result.data.cause });
            latest.current.onFail(input, result.data);
          })();
        },
        reduced ? 0 : PROBE_DELAY_MS,
      );
    },
    [api, reduced],
  );

  const reset = useCallback((): void => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setState(IDLE);
  }, []);

  return { state, start, reset };
}
