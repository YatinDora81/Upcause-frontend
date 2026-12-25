import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./Icon";

/** `btn-d` is console-only (00 §6.3); `styles/app/01-base.css` is what paints it. */
export type ButtonKind = "btn-f" | "btn-t" | "btn-d";

interface ButtonCommonProps {
  readonly label: ReactNode;
  /** 52 §1.6 — the source builder defaults to the outlined `btn-t`. */
  readonly kind?: ButtonKind;
  /** `.btn-s`. The console builder sets this on every button; the marketing page does not. */
  readonly small?: boolean;
  readonly icon?: IconName;
  /**
   * A §5 `.pulse` — a ring that asks for attention three times, then rests (A line 1833). The
   * keyframe is global but the `::before` lives in `styles/site/02-sections-03-07.css`, so this
   * does nothing on the console surface.
   */
  readonly pulse?: boolean;
  readonly className?: string;
}

export interface ButtonProps
  extends
    ButtonCommonProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "type"> {
  readonly fake?: false;
  /** 52 §1.6 — `type="button"` unless the caller is submitting a form. */
  readonly type?: "button" | "submit" | "reset";
}

export interface FakeButtonProps extends ButtonCommonProps {
  readonly fake: true;
}

/**
 * 52 §1.6 — `B(label, act, o)`, with the `data-act`/`data-id`/`data-x` triple collapsed into
 * the caller's own handler. See deviations.md 2026-12-25 entry 15 for the union.
 *
 * `fake` is A's `.fake{pointer-events:none}`: a picture of a button inside a screenshot. It is
 * a `<span>`, so the union above withholds the button attributes rather than dropping an
 * `onClick` on the floor, and it is `aria-hidden` per architecture §6.2's `FakeButton` row.
 */
export function Button(props: ButtonProps | FakeButtonProps): ReactElement {
  const {
    label,
    kind = "btn-t",
    small = false,
    icon,
    pulse = false,
    className,
    fake = false,
    ...rest
  } = props;

  const cls = cx("btn", kind, small && "btn-s", pulse && "pulse", fake && "fake", className);
  const inner = (
    <>
      {icon === undefined ? null : <Icon name={icon} />}
      {label}
    </>
  );

  if (fake) {
    return (
      <span className={cls} aria-hidden="true">
        {inner}
      </span>
    );
  }

  // `type` precedes the spread so a caller's `type="submit"` still wins; placing it after would
  // silently turn every submit button back into a plain one.
  return (
    <button type="button" {...rest} className={cls}>
      {inner}
    </button>
  );
}
