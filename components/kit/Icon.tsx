import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

/**
 * The twenty sprite ids that both surfaces ship, in sprite order (20 §2.3 ∩ 50 §6.2).
 */
export type SharedIconName =
  | "mail"
  | "hash"
  | "headset"
  | "bell"
  | "bubble"
  | "phone"
  | "hook"
  | "users"
  | "check"
  | "play"
  | "sun"
  | "moon"
  | "send"
  | "code"
  | "lock"
  | "clock"
  | "chart"
  | "page"
  | "plug"
  | "spark";

/** Marketing-only ids (20 §2.3). */
export type SiteOnlyIconName =
  "user" | "team" | "vol" | "list" | "globe" | "window" | "key" | "branch";

/** Console-only ids (50 §6.2). */
export type ConsoleOnlyIconName =
  | "pulse"
  | "gear"
  | "search"
  | "plus"
  | "x"
  | "menu"
  | "copy"
  | "out"
  | "card"
  | "storm";

/** Exactly the 28 symbols in `features/site/sprite/SiteSprite.tsx`. */
export type SiteIconName = SharedIconName | SiteOnlyIconName;

/** Exactly the 28 symbols in `features/console/sprite/ConsoleSprite.tsx`. */
export type ConsoleIconName = SharedIconName | ConsoleOnlyIconName;

/**
 * What `Icon` accepts: the union of both sprites, so a typo is a compile error.
 *
 * It cannot be narrower — `Icon` is shared and has no idea which surface renders it. A name
 * that exists only in the other surface's sprite still type-checks and then resolves to
 * nothing at runtime; the two surface unions above are the tool for catching that at the
 * call site when the caller knows its surface.
 */
export type IconName = SiteIconName | ConsoleIconName;

export interface IconProps {
  readonly name: IconName;
  /** Extra classes, e.g. `"solid"`, or `"t-sun"` / `"t-moon"` on the theme button. */
  readonly className?: string;
}

/** 52 §1.1 — `ic(n, c)`. Always `aria-hidden`, never titled; all painting comes from `.ic`. */
export function Icon({ name, className }: IconProps): ReactElement {
  return (
    <svg className={cx("ic", className)} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}
