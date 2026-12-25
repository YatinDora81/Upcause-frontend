import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

export interface EventLogProps {
  /** Pre-formatted text — the raw event JSON, a config file or a shell line. */
  readonly json: string;
  readonly className?: string;
}

/**
 * 50 §3.13 — `pre.ev`, the sunken mono well. `white-space:pre-wrap` + `word-break:break-word`
 * means long URLs wrap instead of scrolling the card.
 */
export function EventLog({ json, className }: EventLogProps): ReactElement {
  return <pre className={cx("ev", className)}>{json}</pre>;
}
