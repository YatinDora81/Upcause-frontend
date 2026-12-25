import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { initials } from "@/lib/format/text";

export interface AvatarProps {
  readonly name: string;
  readonly className?: string;
}

/** 00 §6.2 — `.who`, a 28px initials disc. 55 §C.2.2 renders it beside the full name. */
export function Avatar({ name, className }: AvatarProps): ReactElement {
  return <span className={cx("who", className)}>{initials(name)}</span>;
}
