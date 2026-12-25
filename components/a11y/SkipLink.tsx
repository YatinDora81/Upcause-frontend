import type { ReactElement, ReactNode } from "react";
import { IDS, anchor } from "@/lib/a11y/ids";

export interface SkipLinkProps {
  readonly href?: string;
  readonly children?: ReactNode;
}

/**
 * 20 §1 — the first child of `<body>` on both surfaces.
 *
 * A plain `<a>`, not `<Link>`: `#main` is a same-document jump, and routing it would move the
 * router without moving focus. `.skip` reveals itself on `:focus` rather than `:focus-visible`
 * (00 §5.5) so it appears for every keyboard user, however they got there.
 */
export function SkipLink({
  href = anchor(IDS.main),
  children = "Skip to content",
}: SkipLinkProps): ReactElement {
  return (
    <a className="skip" href={href}>
      {children}
    </a>
  );
}
