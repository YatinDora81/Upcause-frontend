"use client";

import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { CheckGroupField } from "./CheckGroupField";
import {
  fieldErrorId,
  fieldHintId,
  fieldId,
  fieldLabelId,
  type FieldSpec,
  type FormValue,
} from "./field-spec";
import { SelectField } from "./SelectField";
import { TextField } from "./TextField";
import { TextareaField } from "./TextareaField";

const asList = (value: FormValue): readonly string[] =>
  typeof value === "string" ? (value ? [value] : []) : value;

export interface FieldProps {
  readonly spec: FieldSpec;
  readonly value: FormValue;
  /** `""` when the field is clean. The `.errm` slot is rendered either way. */
  readonly error: string;
  readonly onChange: (name: string, value: FormValue) => void;
  /** 52 §1.20 — the `hidden` **attribute**, so the value still submits and `.fd[hidden]` styles. */
  readonly hidden?: boolean;
}

/**
 * 52 §1.16 — `fld(f)`. The trailing `<span class="errm">` is always rendered and is **truly
 * empty** when clean: `.errm:empty{display:none}` is what hides it, and a single space would
 * break that (§4.10).
 *
 * `checks` gets a `<span class="lbl">` instead of a `<label for>` — there is no single control
 * to point at.
 */
export function Field({ spec, value, error, onChange, hidden = false }: FieldProps): ReactElement {
  const id = fieldId(spec.name);
  const hintId = fieldHintId(spec.name);
  const errorId = fieldErrorId(spec.name);
  const describedBy = cx(spec.hint === undefined ? false : hintId, errorId);
  const invalid = error !== "";
  const set = (next: FormValue): void => onChange(spec.name, next);

  return (
    <div className={cx("fd", spec.width)} hidden={hidden}>
      {spec.kind === "checks" ? (
        <span className="lbl" id={fieldLabelId(spec.name)}>
          {spec.label}
        </span>
      ) : (
        <label htmlFor={id}>{spec.label}</label>
      )}

      {spec.kind === "select" ? (
        <SelectField
          spec={spec}
          value={typeof value === "string" ? value : ""}
          invalid={invalid}
          describedBy={describedBy}
          onChange={set}
        />
      ) : spec.kind === "textarea" ? (
        <TextareaField
          spec={spec}
          value={typeof value === "string" ? value : ""}
          invalid={invalid}
          describedBy={describedBy}
          onChange={set}
        />
      ) : spec.kind === "checks" ? (
        <CheckGroupField
          spec={spec}
          value={asList(value)}
          describedBy={describedBy}
          labelledBy={fieldLabelId(spec.name)}
          onChange={set}
        />
      ) : (
        <TextField
          spec={spec}
          value={typeof value === "string" ? value : ""}
          invalid={invalid}
          describedBy={describedBy}
          onChange={set}
        />
      )}

      {spec.hint === undefined ? null : (
        <span className="hint" id={hintId}>
          {spec.hint}
        </span>
      )}
      <span className="errm" id={errorId} data-err={spec.name}>
        {error}
      </span>
    </div>
  );
}
