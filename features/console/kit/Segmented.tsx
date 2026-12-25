// Client: it owns a click handler and writes the caller's view state.
"use client";

import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

export type SegmentedValue = string | number;

export interface SegmentedProps<T extends SegmentedValue> {
  readonly value: T;
  readonly options: readonly (readonly [value: T, label: string])[];
  readonly onChange: (value: T) => void;
  /** `role="group"` has no implicit name; the source leaves it unnamed. */
  readonly label?: string;
  readonly className?: string;
}

/**
 * 52 §1.15 — `seg(key, items)`. `aria-pressed` is the **styling hook**
 * (`.seg button[aria-pressed="true"]`), never a class, and the source compares stringified
 * values because `ui.days` may hold `"30"` where the option holds `30`.
 *
 * `role="group"`, not `radiogroup`: these are toggle buttons, as in the source (§4.10).
 */
export function Segmented<T extends SegmentedValue>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedProps<T>): ReactElement {
  return (
    <div className={cx("seg", className)} role="group" aria-label={label}>
      {options.map(([optionValue, text]) => (
        <button
          key={String(optionValue)}
          type="button"
          aria-pressed={String(value) === String(optionValue)}
          onClick={() => onChange(optionValue)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
