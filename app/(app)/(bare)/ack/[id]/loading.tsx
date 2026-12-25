import type { ReactElement } from "react";
import { AckSkeleton } from "@/features/console/public";

/** The outer boundary for the one hole on this route (§3); it owns `#main` in the page's place. */
export default function AckLoading(): ReactElement {
  return <AckSkeleton />;
}
