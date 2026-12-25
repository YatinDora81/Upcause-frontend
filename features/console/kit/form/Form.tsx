"use client";

import { useEffect, useState, type FormEvent, type ReactElement, type ReactNode } from "react";
import { Field } from "./Field";
import { specValue, type FieldSpec, type FormValue, type FormValues } from "./field-spec";
import { FormFooter } from "./FormFooter";
import { useFormErrors, type FormErrorMap } from "./useFormErrors";

export interface FormProps {
  /** 52 §1.17 — the dispatch key, kept on the element as `data-form` for DOM parity. */
  readonly name: string;
  readonly fields: readonly FieldSpec[];
  readonly submitLabel: string;
  /** Hidden inputs and anything else that submits but is not a `.fd` field. */
  readonly extra?: ReactNode;
  /** Return a non-empty map to reject the submit — the React shape of `return fail(f, errs)`. */
  readonly onSubmit: (values: FormValues) => FormErrorMap | void;
  readonly onCancel: () => void;
  /** Errors owned by the caller, for an async submit (53 §5.3 probes before it saves). */
  readonly errors?: FormErrorMap;
}

const NONE: FormErrorMap = {};

/**
 * 52 §1.18 — `vals(f)`. Read from the DOM, not from state, so the caller's hidden inputs in
 * `extra` arrive too, and so a checkbox group is **always** an array — downstream code calls
 * `.includes()` on it.
 */
export function readFormValues(form: HTMLFormElement): FormValues {
  const out: Record<string, string | string[]> = {};

  new FormData(form).forEach((entry, key) => {
    if (typeof entry !== "string") return;
    const prev = out[key];
    out[key] =
      prev === undefined ? entry : typeof prev === "string" ? [prev, entry] : [...prev, entry];
  });

  for (const box of form.querySelectorAll<HTMLInputElement>("input[type=checkbox]")) {
    if (box.name === "") continue;
    const prev = out[box.name];
    out[box.name] = prev === undefined ? [] : typeof prev === "string" ? [prev] : prev;
  }

  return out;
}

const initialValues = (fields: readonly FieldSpec[]): FormValues =>
  Object.fromEntries(fields.map((spec) => [spec.name, specValue(spec)]));

/**
 * 52 §1.17 — `form(name, fields, submit, extra)`.
 *
 * `noValidate` is not optional: every rule is hand-rolled, and the browser's own bubbles would
 * fire before `onSubmit` ever ran. The form-level slot is `<p class="errm" data-err="_"
 * role="alert">` and, like every other slot, is rendered empty rather than omitted.
 */
export function Form({
  name,
  fields,
  submitLabel,
  extra,
  onSubmit,
  onCancel,
  errors: controlled,
}: FormProps): ReactElement {
  const [values, setValues] = useState<FormValues>(() => initialValues(fields));
  const { errors: own, setErrors, focusFirst, formRef } = useFormErrors();
  const errors = controlled ?? own;

  // An async submit sets `errors` from outside; `fail()` moved focus too, so this does.
  useEffect(() => {
    if (controlled !== undefined && Object.keys(controlled).length > 0) focusFirst(controlled);
  }, [controlled, focusFirst]);

  const change = (field: string, next: FormValue): void => {
    setValues((prev) => ({ ...prev, [field]: next }));
  };

  // 52 §1.20 — `applyShow`: a missing control leaves the field visible.
  const isHidden = (spec: FieldSpec): boolean => {
    if (spec.showWhen === undefined) return false;
    const current = values[spec.showWhen.field];
    return current !== undefined && !spec.showWhen.in.includes(String(current));
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const result = onSubmit(readFormValues(event.currentTarget));
    const next = result ?? NONE;
    setErrors(next);
    focusFirst(next);
  };

  return (
    <form ref={formRef} className="f" data-form={name} noValidate onSubmit={submit}>
      {fields.map((spec) => (
        <Field
          key={spec.name}
          spec={spec}
          value={values[spec.name] ?? specValue(spec)}
          error={errors[spec.name] ?? ""}
          hidden={isHidden(spec)}
          onChange={change}
        />
      ))}
      {extra}
      <p className="errm" data-err="_" role="alert">
        {errors["_"] ?? ""}
      </p>
      <FormFooter submitLabel={submitLabel} onCancel={onCancel} />
    </form>
  );
}
