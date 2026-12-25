import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { IDS } from "@/lib/a11y/ids";

/**
 * The one hole on this route (§3). It owns `#main` because it stands in for the page, and the
 * page is what carries the landmark on a `(bare)` route.
 */
export default function StatusLoading(): ReactElement {
  return (
    <main className="bare-in" id={IDS.main}>
      <Skeleton label="Loading this status page" width="280px" height="34px" />
      <Skeleton height="56px" radius="var(--r2)" />
      <Skeleton lines={4} />
    </main>
  );
}
