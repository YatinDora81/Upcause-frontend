import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { toneOf } from "@/lib/constants/tone";
import { cap } from "@/lib/format/text";

export interface TagProps {
  /** A `ToneStatus` gets a tone class; anything else renders untoned (52 §1.2). */
  readonly status: string;
  readonly text?: ReactNode;
  /**
   * A's six untoned `<span class="tag">` pills carry no `<i>` at all; every toned one does, and
   * B's builder always emits it. See deviations.md 2026-12-25 entry 16.
   */
  readonly dot?: boolean;
  readonly className?: string;
}

/**
 * 52 §1.3 — `tag(s, text)`. The empty `<i/>` is the coloured dot, drawn entirely in CSS, so it
 * is never conditional on the tone. `||` rather than `??`: the source falls back to `cap(s)` on
 * empty text.
 */
export function Tag({ status, text, dot = true, className }: TagProps): ReactElement {
  return (
    <span className={cx("tag", toneOf(status), className)}>
      {dot ? <i /> : null}
      {text || cap(status)}
    </span>
  );
}
