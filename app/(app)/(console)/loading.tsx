import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";

/**
 * The console's default Suspense fallback. It renders inside `main.page`, whose 16px grid gap
 * is the only vertical rhythm (50 §3.3), so these are bare siblings with no wrapper.
 *
 * Exactly one labelled skeleton per route — §4.10 allows one live region per document and the
 * rest are `aria-hidden`.
 */
export default function ConsoleLoading(): ReactElement {
  return (
    <>
      <Skeleton label="Loading" width="240px" height="34px" />
      <Skeleton height="320px" radius="var(--r4)" />
    </>
  );
}
