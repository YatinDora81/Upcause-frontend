import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";

export default function MonitorDetailLoading(): ReactElement {
  return (
    <>
      <Skeleton label="Loading this monitor" width="300px" height="34px" />
      <Skeleton height="96px" radius="var(--r4)" />
      <Skeleton height="380px" radius="var(--r4)" />
    </>
  );
}
