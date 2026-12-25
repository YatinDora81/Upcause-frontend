import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { toneOf, type Tone } from "@/lib/constants/tone";
import { cap } from "@/lib/format/text";

export interface DotProps {
  /** Drives both the tone class and the `aria-label`, as `dot(s)` does. */
  readonly status?: string;
  /**
   * Overrides the derived tone for the dots whose colour is not a status: 55 §A.4.4 writes
   * `dot ${x.tone || "ok"}` from a pass-rate band, not from `TONE`.
   */
  readonly tone?: Tone;
  readonly label?: string;
  readonly className?: string;
}

/** 52 §1.4 — `dot(s)`. `role="img"` + the capitalised status is the whole accessible name. */
export function Dot({ status = "", tone, label, className }: DotProps): ReactElement {
  return (
    <span
      className={cx("dot", tone ?? toneOf(status), className)}
      role="img"
      aria-label={label ?? cap(status)}
    />
  );
}
