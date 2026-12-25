import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface SectionProps {
  /** The scroll-spy and both nav menus link to these; `nav.data.ts` holds the six tracked ones. */
  readonly id: string;
  /**
   * The numbered rule between sections reads it:
   * `.sec:not(.first)::before{content:counter(sec,decimal-leading-zero) "\2002\2002" attr(data-mark)}`
   * (12 §4). A section without it prints its number followed by nothing.
   */
  readonly mark?: string;
  /** `#how` only — `--pad` drops to `clamp(48px,6vw,80px)` and the numbered rule is suppressed. */
  readonly first?: boolean;
  readonly className?: string;
  readonly children?: ReactNode;
}

/**
 * 00 §6.1 — `.sec{--pad:clamp(96px,12vw,160px);padding-top:var(--pad)}`.
 *
 * `--pad` stays a declared custom property rather than an inlined `padding-top`, because §18's
 * section rule positions itself from it (`top:calc(var(--pad) / 2 - 12px)`), and because
 * `html[data-hero="pixel"] .sec.first` re-declares it from `--room` at ≥901px (32 §3.5).
 */
export function Section({
  id,
  mark,
  first = false,
  className,
  children,
}: SectionProps): ReactElement {
  return (
    <section className={cx("sec", first && "first", className)} id={id} data-mark={mark}>
      {children}
    </section>
  );
}
