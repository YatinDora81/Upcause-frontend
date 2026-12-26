import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface AlertBannerProps {
  readonly href: string;
  /** Default tone is down/red; `.warn` and `.quiet` are the modifiers. */
  readonly tone?: "warn" | "quiet";
  /** The left cluster. `.alertb>span:first-child` is what makes it a wrapping flex row. */
  readonly left: ReactNode;
  /** The right-hand label, e.g. "Open the incident". */
  readonly right?: ReactNode;
  readonly className?: string;
}

/**
 * 50 §3.11 / 53 §6.2 — always an `<a>`: `text-decoration:none` is in the rule because the whole
 * banner is the link to the incident.
 */
export function AlertBanner({
  href,
  tone,
  left,
  right,
  className,
}: AlertBannerProps): ReactElement {
  const cls = cx("alertb", tone, className);
  const inner = (
    <>
      <span>{left}</span>
      {right === undefined ? null : <span className="lab">{right}</span>}
    </>
  );

  return href.startsWith("/") ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {inner}
    </a>
  );
}
