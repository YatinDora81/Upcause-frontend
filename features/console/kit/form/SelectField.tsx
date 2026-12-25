"use client";

import type { ReactElement } from "react";
import { fieldId, type SelectFieldSpec } from "./field-spec";

export interface SelectFieldProps {
  readonly spec: SelectFieldSpec;
  readonly value: string;
  readonly invalid: boolean;
  readonly describedBy: string;
  readonly onChange: (value: string) => void;
}

/**
 * 52 §1.7 / §1.16 — a controlled `<select>`: `value={String(cur)}`, **never** `selected` on an
 * option. The source compared stringified values, which is what the controlled form gives for
 * free.
 */
export function SelectField({
  spec,
  value,
  invalid,
  describedBy,
  onChange,
}: SelectFieldProps): ReactElement {
  return (
    <select
      className="in"
      id={fieldId(spec.name)}
      name={spec.name}
      value={String(value)}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value)}
    >
      {spec.options.map(([optionValue, label]) => (
        <option key={optionValue} value={optionValue}>
          {label}
        </option>
      ))}
    </select>
  );
}
