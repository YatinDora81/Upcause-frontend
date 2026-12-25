import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { PrimitiveTag } from "./Box";

export interface TileProps {
  readonly as?: PrimitiveTag;
  readonly className?: string;
  readonly children?: ReactNode;
}

/** 00 §6.1 — a product screen inside a card. */
export function Tile({ as: Tag = "div", className, children }: TileProps): ReactElement {
  return <Tag className={cx("tile", className)}>{children}</Tag>;
}
