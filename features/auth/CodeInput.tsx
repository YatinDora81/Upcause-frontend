"use client";

import { useState, type ChangeEvent, type FocusEvent, type ReactElement } from "react";
import { cx } from "@/lib/cx";
import { atIndex, sanitiseCode } from "./authReducer";
import { ID, LABELS } from "./strings";

const CELLS = [0, 1, 2, 3, 4, 5] as const;

export interface CodeInputProps {
  readonly value: string;
  /** `.auth-code.bad` — the six boxes go red; cleared by the next keystroke. */
  readonly bad: boolean;
  readonly describedBy: string;
  readonly onChange: (next: string) => void;
  /** Typing the sixth digit submits; 40 §4.10 does not wait for the button. */
  readonly onComplete: (code: string) => void;
}

/**
 * 40 §2.6 / §4.10 — one real field lying over six boxes.
 *
 * The input is transparent and absolutely positioned over `.auth-cells`; the digits the visitor
 * sees are the `<i>` cells, and the caret is a `::after` on whichever cell is `.at` and empty.
 * Keeping one input (rather than six) is what makes paste, autofill and `one-time-code` work.
 *
 * Auto-submit happens in the change handler, never in an effect: an effect on `value.length`
 * fires twice under StrictMode and would double-post `/verify` (architecture §6.6).
 */
export function CodeInput({
  value,
  bad,
  describedBy,
  onChange,
  onComplete,
}: CodeInputProps): ReactElement {
  const [focused, setFocused] = useState(false);
  const at = atIndex(value);

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const next = sanitiseCode(event.target.value);
    onChange(next);
    if (next.length === 6) onComplete(next);
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>): void => {
    setFocused(true);
    const field = event.currentTarget;
    const end = field.value.length;
    try {
      // Collapse the selection to the end so the ring lands on the cell the next digit fills.
      field.setSelectionRange(end, end);
    } catch {
      return;
    }
  };

  const cell = (index: number): ReactElement => (
    <i key={index} className={index === at ? "at" : undefined}>
      {value.charAt(index)}
    </i>
  );

  return (
    <div className={cx("auth-code", focused && "on", bad && "bad")}>
      <label className="sr" htmlFor={ID.code}>
        {LABELS.code}
      </label>
      <input
        id={ID.code}
        name="code"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        required
        aria-describedby={describedBy}
        value={value}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={() => setFocused(false)}
      />
      <span className="auth-cells" aria-hidden="true">
        <span>{CELLS.slice(0, 3).map(cell)}</span>
        <b />
        <span>{CELLS.slice(3).map(cell)}</span>
      </span>
    </div>
  );
}
