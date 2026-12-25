import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import s from "./ErrorPanel.module.css";

export interface ErrorPanelProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  /** A digest or an `Error.message`. Monospaced and wrapped; never the only thing on screen. */
  readonly detail?: string;
  /** `"h1"` when the panel *is* the document, `"h2"` when it sits inside a shell. */
  readonly as?: "h1" | "h2";
  /** Pins the panel to the viewport — for `not-found` and `global-error`, not for `error.tsx`. */
  readonly full?: boolean;
  /** The actions. `LinkButton` / `Button` from `components/kit`, so the kit owns `.btn`. */
  readonly children?: ReactNode;
  readonly className?: string;
  readonly id?: string;
}

/**
 * The shared body of every 404 and error boundary. Net-new — the design has `.empty` states but
 * no error page — so it is a CSS Module built from tokens (§4.6).
 *
 * No `role="alert"`: a 404 is not an alert, and the boundaries that *are* one own the
 * announcement. A Server Component, so `app/not-found.tsx` stays server-only; importing it into
 * a `"use client"` boundary is what makes `app/global-error.tsx` work.
 */
export function ErrorPanel({
  title,
  description,
  detail,
  as: Heading = "h2",
  full = false,
  children,
  className,
  id,
}: ErrorPanelProps): ReactElement {
  return (
    <div id={id} className={cx(s["panel"], full && s["full"], className)}>
      <Heading className={s["title"]}>{title}</Heading>
      {description === undefined ? null : <p className={s["body"]}>{description}</p>}
      {detail === undefined ? null : <p className={cx("mono", s["detail"])}>{detail}</p>}
      {children === undefined ? null : <div className={s["actions"]}>{children}</div>}
    </div>
  );
}
