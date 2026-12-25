import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export type TimelineTone = "late" | "quiet" | "bad" | "";

export interface TimelineItem {
  readonly key: string;
  /** Goes inside `<time>`; `.tline time` is the 70px mono column. */
  readonly time: ReactNode;
  readonly title: ReactNode;
  readonly body?: ReactNode;
  readonly tone?: TimelineTone;
  /**
   * 53 §8.3 writes the second line as `<span class="lab">`, 54 §12.1 as a bare `<span>`.
   * Undefined leaves the attribute off, which is what the bare form needs.
   */
  readonly bodyClassName?: string;
}

export interface TimelineProps {
  readonly items: readonly TimelineItem[];
  readonly className?: string;
}

/** 00 §6.2 — `.tline`. Always an `<ol>`: every call site in 53/54 is chronological. */
export function Timeline({ items, className }: TimelineProps): ReactElement {
  return (
    <ol className={cx("tline", className)}>
      {items.map((item) => (
        <li key={item.key} className={item.tone ?? ""}>
          <time>{item.time}</time>
          <div>
            <b>{item.title}</b>
            {item.body === undefined ? null : (
              <span className={item.bodyClassName}>{item.body}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
