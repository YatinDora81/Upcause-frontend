// Client: a `tr.go` row navigates on click and on Enter, so it needs the router and handlers.
"use client";

import { useRouter } from "next/navigation";
import type { KeyboardEvent, ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { EmptyState, type EmptyStateProps } from "./EmptyState";

export interface Column<R> {
  readonly header: ReactNode;
  readonly cell: (row: R, index: number) => ReactNode;
  /** `.num` — right-aligned, tabular figures, no wrap. Applied to the `<th>` **and** the `<td>`. */
  readonly numeric?: boolean;
  /** Extra class, e.g. `"hide-s"`. Follows `num` in the class string, as the builder does. */
  readonly className?: string;
}

export interface TableProps<R> {
  readonly columns: readonly Column<R>[];
  readonly rows: readonly R[];
  readonly empty: EmptyStateProps;
  /** Supplying it turns every row into `tr.go` — a whole-row link. */
  readonly href?: (row: R) => string;
  readonly rowKey: (row: R) => string;
  /** `.tbl.sm` — the 6×10 padding variant. */
  readonly small?: boolean;
}

/**
 * 52 §1.11 — `table(cols, rows, empty, go)`.
 *
 * `div.scroll` only exists when there are rows; the empty state replaces the whole table. It
 * must stay a **direct** child of `.box`, because `.box>.scroll:first-child` /
 * `.box>.scroll:last-child` are what round the card's corners (50 §3.8).
 */
export function Table<R>({
  columns,
  rows,
  empty,
  href,
  rowKey,
  small = false,
}: TableProps<R>): ReactElement {
  const router = useRouter();

  if (rows.length === 0) return <EmptyState {...empty} />;

  const cellClass = (c: Column<R>): string | undefined =>
    cx(c.numeric === true && "num", c.className) || undefined;

  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, to: string): void => {
    // 52 §8: the source only acts when the row itself has focus, never a control inside it.
    if (event.key !== "Enter" || event.target !== event.currentTarget) return;
    event.preventDefault();
    router.push(to);
  };

  return (
    <div className="scroll">
      <table className={cx("tbl", small && "sm")}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} className={cellClass(c)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => {
            const to = href?.(row);
            return (
              <tr
                key={rowKey(row)}
                className={to === undefined ? undefined : "go"}
                tabIndex={to === undefined ? undefined : 0}
                onClick={to === undefined ? undefined : () => router.push(to)}
                onKeyDown={to === undefined ? undefined : (e) => onKeyDown(e, to)}
              >
                {columns.map((c, i) => (
                  <td key={i} className={cellClass(c)}>
                    {c.cell(row, rowIndex)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
