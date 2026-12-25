import type { ReactElement, ReactNode } from "react";
import type { RegionId } from "@/lib/api/contracts/scalars";
import { cx } from "@/lib/cx";

export interface RegionRowProps {
  /** Printed as-is in the 44px mono column: `sgp`, `fra`, `iad`. */
  readonly region: RegionId;
  /** The middle, flexible column — the region's display name. */
  readonly children: ReactNode;
  /** The right, auto-width column. */
  readonly value: ReactNode;
  /** `ok` / `bad` colour the value (53 §6.5, §8.3); `""` leaves it in body text. */
  readonly tone?: "ok" | "bad" | "";
  readonly className?: string;
}

/** 50 §3.13 — `.rg`, a `44px | 1fr | auto` grid with a hairline above every row but the first. */
export function RegionRow({
  region,
  children,
  value,
  tone = "",
  className,
}: RegionRowProps): ReactElement {
  return (
    <div className={cx("rg", className)}>
      <span className="mono">{region}</span>
      <span>{children}</span>
      <span className={cx("mono", tone)}>{value}</span>
    </div>
  );
}
