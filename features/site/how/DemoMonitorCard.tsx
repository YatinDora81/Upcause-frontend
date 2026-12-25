import type { ReactElement } from "react";
import { Chip, Tag } from "@/components/kit";
import { cx } from "@/lib/cx";
import {
  DEMO_IDS,
  DEMO_REGIONS,
  HOW_COPY,
  PLOT,
  type LogRow,
  type RegionTones,
  type StatusKind,
  type TallyTone,
} from "./how.data";

export interface DemoMonitorCardProps {
  readonly status: StatusKind;
  readonly regions: RegionTones;
  readonly tally: string;
  readonly tallyTone: TallyTone;
  readonly log: LogRow;
}

/**
 * 21 §1.5–1.8 — the left half of the product window: the monitor header, the response-time
 * plot, the three regions and the rolling log line.
 *
 * Every panel here is shown by an ancestor-state selector on `#app`, so the whole card is in
 * the DOM at every step; only the single-winner `on` class moves. The `<svg>`, `.deploy` and
 * `.axis-row` are `aria-hidden` exactly as authored — the numbers are already in the log line.
 */
export function DemoMonitorCard({
  status,
  regions,
  tally,
  tallyTone,
  log,
}: DemoMonitorCardProps): ReactElement {
  return (
    <div className="main">
      <div className="m-head">
        <div className="m-title">
          <strong className="m-name">{HOW_COPY.monitor}</strong>
          <Chip label={HOW_COPY.kind} />
          <Chip label={HOW_COPY.interval} />
        </div>
        <div className="status" id={DEMO_IDS.status}>
          <Tag status="up" text={HOW_COPY.up} className={cx("up", status === "up" && "on")} />
          <Tag
            status="suspect"
            text={HOW_COPY.suspect}
            className={cx("susp", status === "susp" && "on")}
          />
          <Tag status="down" text={HOW_COPY.down} className={cx("dn", status === "dn" && "on")} />
        </div>
      </div>

      {/* 21 §4.5 — this wrapper carries no class and is structurally required. */}
      <div>
        <div className="row-b">
          <span className="lab">{HOW_COPY.plotLabel}</span>
          <span className="lab">{HOW_COPY.plotRange}</span>
        </div>
        <div className="plot">
          <svg viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">
            <path className="gl" d={PLOT.gridlines} />
            <path className="ar" d={PLOT.area} />
            <path className="ln" d={PLOT.line} />
            <g className="tail-ok">
              <path className="ar" d={PLOT.tailOk.area} />
              <path className="ln" d={PLOT.tailOk.line} />
            </g>
            <g className="tail-bad">
              <path className="ar" d={PLOT.tailBad.area} />
              <path className="ln" d={PLOT.tailBad.line} />
              <path className="arb" d={PLOT.tailBad.spikeArea} />
              <path className="lnb" d={PLOT.tailBad.spikeLine} />
            </g>
            <g className="tail-fix">
              <path className="arb" d={PLOT.tailFix.spikeArea} />
              <path className="lnb" d={PLOT.tailFix.spikeLine} />
              <path className="ar" d={PLOT.tailFix.area} />
              <path className="ln" d={PLOT.tailFix.line} />
            </g>
          </svg>
          <span className="deploy" aria-hidden="true">
            <b>{HOW_COPY.deploy}</b>
          </span>
        </div>
        <div className="axis-row" aria-hidden="true">
          {HOW_COPY.axis.map((at) => (
            <span key={at}>{at}</span>
          ))}
        </div>
      </div>

      <div className="regions">
        <div className="row-b">
          <span className="lab">{HOW_COPY.checkedFrom}</span>
          {/* 30 §1.7 writes `className = "lab " + tone`, so this node carries nothing else. */}
          <span className={cx("lab", tallyTone)} id={DEMO_IDS.tally}>
            {tally}
          </span>
        </div>
        {DEMO_REGIONS.map((region, i) => {
          const tone = regions[i];
          return (
            <div className="rg" data-r={region.code} key={region.code}>
              <span className="rc">{region.code}</span>
              <span>{region.name}</span>
              <span className="rv">
                <span className={cx("v", "ok", tone === "ok" && "on")}>
                  {region.ok[0]}
                  <i>{region.ok[1]}</i>
                </span>
                {region.wait === null ? null : (
                  <span className={cx("v", "wait", "warn", tone === "wait" && "on")}>
                    {region.wait}
                  </span>
                )}
                <span className={cx("v", "bad", tone === "bad" && "on")}>
                  {region.bad[0]}
                  <i>{region.bad[1]}</i>
                </span>
              </span>
            </div>
          );
        })}
      </div>

      <p className="logline">
        <span className="mono" id={DEMO_IDS.logTime}>
          {log[0]}
        </span>
        <span id={DEMO_IDS.logText}>{log[1]}</span>
      </p>
    </div>
  );
}
