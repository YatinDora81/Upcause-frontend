"use client";

import { Fragment, useEffect, useRef, useState, type ReactElement } from "react";
import { Button, Icon } from "@/components/kit";
import { vars } from "@/lib/css-vars";
import { useAnnounce } from "@/lib/hooks/useAnnounce";
import { useRafLoop, type RafLoop } from "@/lib/hooks/useRafLoop";
import { BrandChip } from "@/features/site/channels/BrandLogo";
import {
  ackVerdict,
  clock,
  cost,
  END,
  ESCALATION_COPY,
  nodeView,
  SENT,
  SIM_NODES,
  SNAPSHOT_T,
  SPEED,
  STEP,
  timeoutVerdict,
  wireFill,
} from "./escalation.data";
import { SIM_BAR, SIM_IDS, SIM_NODE_ICON } from "./sim-classes";

interface Painted {
  /** The node that is ringing, or — once a run has ended — the one that answered. */
  readonly cur: number;
  /** Acknowledged. The ten-minute timeout ends the run **without** setting it (31 §4.7). */
  readonly ended: boolean;
  /** Simulated seconds at that moment; only the acknowledged line prints it. */
  readonly at: number;
}

/** What happened that night: acknowledged on step 2, 343 s in. */
const SNAPSHOT: Painted = { cur: 1, ended: true, at: SNAPSHOT_T };

/**
 * 31 §4 — the escalation policy, run again from 03:01:36.
 *
 * Client: ten seconds of `requestAnimationFrame`, two buttons and a focus move. It covers the
 * flow and the bar only — the card, its id and the top strip stay server markup.
 *
 * The clock, the cost and the two wire fills are written straight to the DOM from the frame
 * loop and are **never** re-rendered by React: their JSX holds the snapshot values for the
 * life of the component, so React's diff always finds them unchanged and leaves the imperative
 * writes alone (§4.7, 30 §1 porting notes). Everything that changes at a step boundary — node
 * classes, result lines, the verdict, which button is `hidden` — is ordinary state.
 *
 * `t` is derived from elapsed wall time, so a dropped frame or a backgrounded tab resumes at
 * the right simulated second instead of running slow.
 *
 * Reduced motion is deliberately ignored here, as in the source (31 §4.9): the run is
 * user-initiated, and there is nothing to see if it does not run.
 */
export function EscalationSim(): ReactElement {
  const [painted, setPainted] = useState<Painted>(SNAPSHOT);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [verdict, setVerdict] = useState<string>(ESCALATION_COPY.night);

  const announce = useAnnounce();
  const clockEl = useRef<HTMLElement>(null);
  const costEl = useRef<HTMLElement>(null);
  const wires = useRef<(HTMLLIElement | null)[]>([]);
  /** Simulated seconds since the alert. */
  const t = useRef(SNAPSHOT_T);
  /** The node the last `paint` treated as current; `-1` resets it so the first frame repaints. */
  const step = useRef(SNAPSHOT.cur);
  const restoreFocus = useRef(false);

  const readout = (): void => {
    const now = t.current;
    if (clockEl.current) clockEl.current.textContent = clock(SENT + now);
    if (costEl.current) costEl.current.textContent = cost(now);
    wires.current.forEach((wire, i) => wire?.style.setProperty("--p", wireFill(now, i)));
  };

  /** The loop reaches `finish` and `finish` reaches back; the ref breaks the declaration cycle. */
  const loopRef = useRef<RafLoop | null>(null);

  const finish = (text: string): void => {
    loopRef.current?.stop();
    restoreFocus.current = document.activeElement?.id === SIM_IDS.ack;
    setRunning(false);
    setFinished(true);
    setVerdict(text);
    announce(text);
  };

  const loop = useRafLoop((elapsedMs) => {
    const now = Math.min(END, Math.max(0, (elapsedMs / 1000) * SPEED));
    t.current = now;
    const s = now >= END ? 2 : Math.floor(now / STEP);
    if (s !== step.current) {
      step.current = s;
      setPainted({ cur: s, ended: false, at: now });
    }
    readout();
    if (now >= END) finish(timeoutVerdict(now));
  });

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  const start = (): void => {
    t.current = 0;
    step.current = -1;
    setVerdict(ESCALATION_COPY.started);
    setRunning(true);
    loop.start();
  };

  const acknowledge = (): void => {
    if (!loop.isRunning() || step.current < 0) return;
    const cur = step.current;
    setPainted({ cur, ended: true, at: t.current });
    readout();
    finish(ackVerdict(cur, t.current));
  };

  /**
   * Focus follows the control that is actually there: Acknowledge the moment a run starts, and
   * back to Run when it ends. The source only did the first half and left focus on a button it
   * had just hidden, which drops the keyboard user back on `<body>` (31 §4.9).
   */
  useEffect(() => {
    if (running) {
      document.getElementById(SIM_IDS.ack)?.focus();
      return;
    }
    if (restoreFocus.current) {
      restoreFocus.current = false;
      document.getElementById(SIM_IDS.run)?.focus();
    }
  }, [running]);

  return (
    <>
      <ol className="flow">
        {SIM_NODES.map((node, i) => {
          const view = nodeView(i, painted.cur, painted.ended, painted.at);
          return (
            <Fragment key={node.step}>
              {i === 0 ? null : (
                <li
                  className="wire"
                  aria-hidden="true"
                  style={vars({ "--p": wireFill(SNAPSHOT_T, i - 1) })}
                  ref={(el) => {
                    wires.current[i - 1] = el;
                  }}
                >
                  <span>{ESCALATION_COPY.wire}</span>
                  <i />
                </li>
              )}
              <li className={view.className}>
                <div className="nd-top">
                  <span className={SIM_NODE_ICON} aria-hidden="true">
                    <Icon name={node.icon} />
                  </span>
                  <p className="nd-k">
                    <b>{node.step}</b>
                    <span className="mono">{node.at}</span>
                  </p>
                  <span className="vol" data-v={node.loudness} role="img" aria-label={node.volume}>
                    <Icon name="vol" />
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
                <h3>{node.title}</h3>
                <p className="nd-ch">
                  {node.chips.map((chip) => (
                    <BrandChip
                      key={chip.label}
                      label={chip.label}
                      glyph={chip.icon}
                      brand={chip.brand}
                    />
                  ))}
                </p>
                <p className="nd-r">{view.result}</p>
              </li>
            </Fragment>
          );
        })}
      </ol>

      <div className={SIM_BAR}>
        <p className="sim-n">
          <span className="lab">{ESCALATION_COPY.clockLabel}</span>
          <b id={SIM_IDS.clock} ref={clockEl}>
            {clock(SENT + SNAPSHOT_T)}
          </b>
        </p>
        <p className="sim-n">
          <span className="lab">{ESCALATION_COPY.costLabel}</span>
          <b className="bad" id={SIM_IDS.cost} ref={costEl}>
            {cost(SNAPSHOT_T)}
          </b>
        </p>
        <p className="sim-v" id={SIM_IDS.verdict}>
          {verdict}
        </p>
        <p className="sim-btns">
          <Button
            id={SIM_IDS.run}
            kind="btn-f"
            small
            hidden={running}
            onClick={start}
            label={
              <>
                <Icon name="play" className="solid" />
                <span>{finished ? ESCALATION_COPY.rerun : ESCALATION_COPY.run}</span>
              </>
            }
          />
          <Button
            id={SIM_IDS.ack}
            kind="btn-f"
            small
            hidden={!running}
            icon="check"
            onClick={acknowledge}
            label={ESCALATION_COPY.ack}
          />
        </p>
      </div>
    </>
  );
}
