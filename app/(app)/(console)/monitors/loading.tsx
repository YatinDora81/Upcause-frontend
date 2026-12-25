import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";

export default function MonitorsLoading(): ReactElement {
  return (
    <>
      <Skeleton label="Loading monitors" width="240px" height="34px" />
      <Skeleton height="132px" radius="var(--r4)" />
      <Skeleton height="420px" radius="var(--r4)" />
    </>
  );
}
