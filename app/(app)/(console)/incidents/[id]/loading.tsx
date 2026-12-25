import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";

export default function IncidentDetailLoading(): ReactElement {
  return (
    <>
      <Skeleton label="Loading this incident" width="300px" height="34px" />
      <Skeleton height="120px" radius="var(--r4)" />
      <Skeleton height="380px" radius="var(--r4)" />
    </>
  );
}
