import type { InputHTMLAttributes, ReactNode } from "react";

/**
 * The form vocabulary: value types, field specs and the id helpers.
 *
 * A leaf module on purpose. `Field` dispatches to the four concrete controls and each of them
 * needs these types back, so keeping them here is what stops that pair from forming an import
 * cycle through `Field.tsx`.
 */

/** A checkbox group is **always** an array, even empty (52 §1.18). Everything else is a string. */
export type FormValue = string | readonly string[];
export type FormValues = Readonly<Record<string, FormValue>>;

export type FieldOption = readonly [value: string, label: string];

/** 52 §1.20 — `data-show="field=a,b"`: hidden unless the named control's value is in the list. */
export interface FieldVisibility {
  readonly field: string;
  readonly in: readonly string[];
}

/** The subset of `<input>` attributes the source's raw `attrs` string ever sets. */
export type InputExtraAttrs = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  | "min"
  | "max"
  | "step"
  | "readOnly"
  | "required"
  | "autoFocus"
  | "autoComplete"
  | "inputMode"
  | "maxLength"
  | "pattern"
>;

interface FieldSpecBase {
  readonly name: string;
  readonly label: string;
  /** Extra class on the `.fd` wrapper. `"half"` is the only one the forms use. */
  readonly width?: string;
  /** Not escaped in the source — callers pass markup. */
  readonly hint?: ReactNode;
  readonly showWhen?: FieldVisibility;
}

export interface InputFieldSpec extends FieldSpecBase {
  readonly kind: "input";
  /** Any `<input>` type; default `"text"`. */
  readonly type?: string;
  readonly value?: string;
  readonly placeholder?: string;
  readonly attrs?: InputExtraAttrs;
}

export interface SelectFieldSpec extends FieldSpecBase {
  readonly kind: "select";
  readonly value?: string;
  readonly options: readonly FieldOption[];
}

export interface TextareaFieldSpec extends FieldSpecBase {
  readonly kind: "textarea";
  readonly value?: string;
  readonly placeholder?: string;
  readonly rows?: number;
}

export interface ChecksFieldSpec extends FieldSpecBase {
  readonly kind: "checks";
  readonly value?: readonly string[];
  readonly options: readonly FieldOption[];
}

export type FieldSpec = InputFieldSpec | SelectFieldSpec | TextareaFieldSpec | ChecksFieldSpec;

/** 52 §1.16 — the DOM id is always `"f-" + name`. */
export const fieldId = (name: string): string => `f-${name}`;
export const fieldHintId = (name: string): string => `f-${name}-hint`;
export const fieldErrorId = (name: string): string => `f-${name}-err`;
export const fieldLabelId = (name: string): string => `f-${name}-lbl`;

/** The initial value a spec contributes to the form's state. */
export const specValue = (spec: FieldSpec): FormValue =>
  spec.kind === "checks" ? (spec.value ?? []) : (spec.value ?? "");
