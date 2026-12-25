import type { ReactElement } from "react";
import type { ComponentState } from "@/lib/api/contracts/scalars";
import { cx } from "@/lib/cx";
import { STATUS_COPY } from "./public.copy";

export interface StatusBannerProps {
  /**
   * The snapshot's own `banner`, already resolved by the engine. Its precedence is down →
   * degraded → maintenance → up, which is **not** the per-component order (54 §12.2).
   */
  readonly state: ComponentState;
}

/** 54 §12.2 — `<p class="sp-ban {tone}"><i></i>{text}</p>`. */
export function StatusBanner({ state }: StatusBannerProps): ReactElement {
  const [tone, text] = STATUS_COPY.banner[state];

  return (
    <p className={cx("sp-ban", tone)}>
      {/* The empty `<i>` is the dot slot; `.sp-ban i` paints it in `currentColor`. */}
      <i />
      {text}
    </p>
  );
}
