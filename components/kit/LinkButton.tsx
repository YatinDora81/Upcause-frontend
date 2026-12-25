import Link from "next/link";
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./Icon";
import type { ButtonKind } from "./Button";

export interface LinkButtonProps extends Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "className" | "children" | "href"
> {
  readonly label: ReactNode;
  readonly href: string;
  readonly kind?: ButtonKind;
  readonly small?: boolean;
  readonly icon?: IconName;
  readonly className?: string;
}

/**
 * 52 §7 — `<a class="btn …">`. A button that navigates, so it is an anchor and not a
 * `<button>` with a router call: it has to survive middle-click, copy-link and no JS.
 *
 * Routed hrefs go through `next/link`; `#…` and absolute URLs stay plain anchors, because a
 * hash is a same-document jump and an absolute URL leaves the app. Prefetch is left on the
 * default — never `prefetch={true}` (§3 rule 8).
 */
export function LinkButton({
  label,
  href,
  kind = "btn-t",
  small = false,
  icon,
  className,
  ...rest
}: LinkButtonProps): ReactElement {
  const cls = cx("btn", kind, small && "btn-s", className);
  const inner = (
    <>
      {icon === undefined ? null : <Icon name={icon} />}
      {label}
    </>
  );

  return href.startsWith("/") ? (
    <Link {...rest} href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <a {...rest} href={href} className={cls}>
      {inner}
    </a>
  );
}
