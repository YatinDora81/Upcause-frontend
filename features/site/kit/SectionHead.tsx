import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface SectionHeadProps {
  readonly title: ReactNode;
  /** `#features` ships a head with no lede (A line 2080); the other eight all have one. */
  readonly lede?: ReactNode;
  readonly className?: string;
}

/**
 * 00 §6.1 — `.head`: a `minmax(0,1.15fr) minmax(0,.85fr)` grid with `align-items:end`, so the
 * two baselines meet. `.head h2{max-width:14em}` and `.head .lede{max-width:32em}` do the
 * measure; nothing here sets a width.
 */
export function SectionHead({ title, lede, className }: SectionHeadProps): ReactElement {
  return (
    <div className={cx("head", className)}>
      <h2>{title}</h2>
      {lede === undefined ? null : <p className="lede">{lede}</p>}
    </div>
  );
}
