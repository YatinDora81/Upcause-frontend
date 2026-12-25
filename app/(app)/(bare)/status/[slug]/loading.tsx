import type { ReactElement } from "react";
import { StatusSkeleton } from "@/features/console/public";

/**
 * The outer boundary for the one hole on this route (§3). It owns `#main` because it stands in
 * for the page, and the page is what carries the landmark on a `(bare)` route.
 */
export default function StatusLoading(): ReactElement {
  return <StatusSkeleton />;
}
