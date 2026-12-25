"use client";

import type { ReactElement } from "react";
import { fieldId, type TextareaFieldSpec } from "./field-spec";

export interface TextareaFieldProps {
  readonly spec: TextareaFieldSpec;
  readonly value: string;
  readonly invalid: boolean;
  readonly describedBy: string;
  readonly onChange: (value: string) => void;
}

/** 52 §1.16 — `rows` defaults to 4; `textarea.in` is the mono, vertically resizable variant. */
export function TextareaField({
  spec,
  value,
  invalid,
  describedBy,
  onChange,
}: TextareaFieldProps): ReactElement {
  return (
    <textarea
      className="in"
      id={fieldId(spec.name)}
      name={spec.name}
      rows={spec.rows ?? 4}
      value={value}
      placeholder={spec.placeholder}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
