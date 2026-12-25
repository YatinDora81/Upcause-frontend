import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { Mark } from "./Mark";

export interface BrandProps {
  /** A's nav points it at `#top`; the console's sidebar at `HOME_URL`. */
  readonly href: string;
  readonly className?: string;
}

/**
 * 52 §1.24 — `BRAND`. A plain anchor on purpose: both authored call sites are either a
 * same-document hash or a hop between the two root layouts, and neither can be a client
 * navigation.
 *
 * `translate="no"` on the wordmark is load-bearing — "Upcause" is a name, and a browser
 * translator will otherwise render it as something else.
 */
export function Brand({ href, className }: BrandProps): ReactElement {
  return (
    <a className={cx("brand", className)} href={href}>
      <Mark />
      <span className="word" translate="no">
        Upcause
      </span>
    </a>
  );
}
