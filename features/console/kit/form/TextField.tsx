"use client";

import type { ReactElement } from "react";
import { fieldId, type InputFieldSpec } from "./field-spec";

export interface TextFieldProps {
  readonly spec: InputFieldSpec;
  readonly value: string;
  readonly invalid: boolean;
  readonly describedBy: string;
  readonly onChange: (value: string) => void;
}

/**
 * 52 §1.16 — the default control. `aria-invalid` is written only when it is `true` (§4.10);
 * the source's `aria-invalid="false"` on clean fields is noise no reader needs.
 */
export function TextField({
  spec,
  value,
  invalid,
  describedBy,
  onChange,
}: TextFieldProps): ReactElement {
  return (
    <input
      {...spec.attrs}
      className="in"
      id={fieldId(spec.name)}
      name={spec.name}
      type={spec.type ?? "text"}
      value={value}
      placeholder={spec.placeholder}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
