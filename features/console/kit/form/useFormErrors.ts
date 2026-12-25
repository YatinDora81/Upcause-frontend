"use client";

import { useCallback, useRef, useState, type RefObject } from "react";

/** Keyed by field name. `"_"` is the form-level message (52 §1.17). */
export type FormErrorMap = Readonly<Record<string, string>>;

export interface FormErrorsApi {
  readonly errors: FormErrorMap;
  readonly setErrors: (next: FormErrorMap) => void;
  /**
   * Focuses the first errored control that is not `_`, as `fail()` does. Pass the map
   * explicitly when calling in the same tick as `setErrors` — state has not landed yet.
   */
  readonly focusFirst: (errs?: FormErrorMap) => void;
  readonly formRef: RefObject<HTMLFormElement | null>;
}

const NONE: FormErrorMap = {};

/**
 * 52 §1.19 — `fail(f, errs)`, minus the direct DOM writes. The slots and `aria-invalid` are
 * rendered from `errors`; the one thing that still has to reach the DOM is the focus move,
 * because only the form knows which control carries a given name.
 */
export function useFormErrors(): FormErrorsApi {
  const [errors, setState] = useState<FormErrorMap>(NONE);
  const latest = useRef<FormErrorMap>(NONE);
  const formRef = useRef<HTMLFormElement | null>(null);

  const setErrors = useCallback((next: FormErrorMap): void => {
    latest.current = next;
    setState(next);
  }, []);

  const focusFirst = useCallback((errs?: FormErrorMap): void => {
    const map = errs ?? latest.current;
    const form = formRef.current;
    if (form === null) return;

    const name = Object.keys(map).find((key) => key !== "_" && map[key]);
    if (name === undefined) return;

    const found = form.elements.namedItem(name);
    // A checkbox group resolves to a RadioNodeList; focus its first box.
    const target = found instanceof RadioNodeList ? found[0] : found;
    if (target instanceof HTMLElement) target.focus();
  }, []);

  return { errors, setErrors, focusFirst, formRef };
}
