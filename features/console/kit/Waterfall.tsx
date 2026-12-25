import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

export interface WaterfallProps {
  readonly dns: number;
  readonly tcp: number;
  readonly tls: number;
  readonly ttfb: number;
  /**
   * `c.total`. The four segments are a share of the whole check, not of each other, so the
   * bar deliberately does not fill when the phases do not add up to the total (53 §3.3).
   */
  readonly total: number;
  readonly className?: string;
}

/**
 * 53 §3.3 — `fall(c)`. `.fall i` has no width rule at all in the CSS (50 §3.9): the four
 * widths are data and must arrive inline.
 */
export function Waterfall({ dns, tcp, tls, ttfb, total, className }: WaterfallProps): ReactElement {
  const share = (v: number): string => ((100 * v) / Math.max(total, 1)).toFixed(1) + "%";

  return (
    <span
      className={cx("fall", className)}
      title={`dns ${dns} + tcp ${tcp} + tls ${tls} + first byte ${ttfb} ms`}
    >
      {[dns, tcp, tls, ttfb].map((v, i) => (
        // Positional: `.fall i:nth-child(n)` is what darkens each phase left → right.
        <i key={i} style={{ width: share(v) }} />
      ))}
    </span>
  );
}
