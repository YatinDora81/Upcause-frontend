import type { ReactElement, ReactNode } from "react";

export interface EmptyTextProps {
  readonly text: ReactNode;
}

export interface EmptyPanelProps {
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly action?: ReactNode;
}

/** 52 §1.10 — the bare-string form and the `{t, d, a}` form. */
export type EmptyStateProps = EmptyTextProps | EmptyPanelProps;

const isText = (p: EmptyStateProps): p is EmptyTextProps => "text" in p;

/**
 * 52 §1.10 — `emptyState(e)`. The string form is a `<p class="empty">`, the object form a
 * `<div class="empty">` with `<b>`, `<p>` and an optional action; `.empty .btn` adds the 10px
 * top margin, so the action is a plain `.btn` with no wrapper (50 §3.10).
 */
export function EmptyState(props: EmptyStateProps): ReactElement {
  if (isText(props)) return <p className="empty">{props.text}</p>;
  return (
    <div className="empty">
      <b>{props.title}</b>
      <p>{props.description}</p>
      {props.action}
    </div>
  );
}
