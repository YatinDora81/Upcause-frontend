"use client";

import type { ReactElement } from "react";
import type { ChecksFieldSpec } from "./field-spec";

export interface CheckGroupFieldProps {
  readonly spec: ChecksFieldSpec;
  /** Always an array — `vals()` normalises an untouched group to `[]`, never `undefined`. */
  readonly value: readonly string[];
  readonly describedBy: string;
  readonly labelledBy: string;
  readonly onChange: (value: readonly string[]) => void;
}

/**
 * 52 §1.16 / §1.18 — the `.checks` group. There is no single control for the `<label for>` to
 * point at, so the group is named by the `.lbl` span through `aria-labelledby`.
 *
 * The next value is rebuilt from `spec.options`, so the submitted order is always the option
 * order and never click order.
 */
export function CheckGroupField({
  spec,
  value,
  describedBy,
  labelledBy,
  onChange,
}: CheckGroupFieldProps): ReactElement {
  const toggle = (key: string, checked: boolean): void => {
    onChange(
      spec.options
        .map(([optionValue]) => optionValue)
        .filter((optionValue) => (optionValue === key ? checked : value.includes(optionValue))),
    );
  };

  return (
    <div
      className="checks"
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      {spec.options.map(([optionValue, label]) => (
        <label className="ck" key={optionValue}>
          <input
            type="checkbox"
            name={spec.name}
            value={optionValue}
            checked={value.includes(optionValue)}
            onChange={(event) => toggle(optionValue, event.target.checked)}
          />
          {label}
        </label>
      ))}
    </div>
  );
}
