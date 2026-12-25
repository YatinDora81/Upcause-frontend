import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export type KeyValueRow = readonly [key: ReactNode, value: ReactNode];

export interface KeyValueProps {
  readonly rows: readonly KeyValueRow[];
  readonly className?: string;
}

/**
 * 52 §1.8 — `kv(rows)`. Neither side is escaped in the source: callers pass `tag(...)`, `<a>`,
 * `<code>` and `<br>`-joined lists into the value, so both sides are `ReactNode`.
 *
 * The `<div>` wrapper per row is load-bearing — `.kv>div` is what draws the hairline and
 * `.kv>div:first-child` is what removes the first one.
 */
export function KeyValue({ rows, className }: KeyValueProps): ReactElement {
  return (
    <dl className={cx("kv", className)}>
      {rows.map(([term, value], i) => (
        // Rows are positional: the same list, in the same order, on every render.
        <div key={i}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
