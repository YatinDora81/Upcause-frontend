"use client";

import { useState, type ReactElement } from "react";
import { Tile } from "@/components/kit";
import { usd } from "@/lib/format";
import { CALC_COPY, MINUTES, VALUE, incidentCost, minutesText, perMinute } from "./calc.data";

/**
 * 22 §3.6 / 30 §4.1 — card 4, "How bad?".
 *
 * Client: two range inputs and their derived text. All four outputs are computed during render
 * from the two slider values, so there is nothing to synchronise and no effect — the source's
 * `calc()` on load is just the server render, which seeds 12000 / 7 (§7.3).
 */
export function CostCalculator(): ReactElement {
  const [value, setValue] = useState(VALUE.initial);
  const [minutes, setMinutes] = useState(MINUTES.initial);

  return (
    <Tile className="ui calc">
      <div>
        <label htmlFor={VALUE.id}>
          {CALC_COPY.valueLabel}
          <output htmlFor={VALUE.id}>{usd(value)}</output>
        </label>
        <input
          type="range"
          id={VALUE.id}
          min={VALUE.min}
          max={VALUE.max}
          step={VALUE.step}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
        />
        <label htmlFor={MINUTES.id}>
          {CALC_COPY.minutesLabel}
          <output htmlFor={MINUTES.id}>{minutesText(minutes)}</output>
        </label>
        <input
          type="range"
          id={MINUTES.id}
          min={MINUTES.min}
          max={MINUTES.max}
          step={MINUTES.step}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
        />
      </div>
      <div className="calc-out">
        <span className="lab">{CALC_COPY.costLead}</span>
        <span className="calc-n">{incidentCost(value, minutes)}</span>
        <span className="lab">{perMinute(value) + CALC_COPY.rateSuffix}</span>
      </div>
    </Tile>
  );
}
