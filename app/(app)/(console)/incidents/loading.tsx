import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";

export default function IncidentsLoading(): ReactElement {
  return (
    <>
      <Skeleton label="Loading incidents" width="240px" height="34px" />
      <Skeleton height="96px" radius="var(--r4)" />
      <Skeleton height="420px" radius="var(--r4)" />
    </>
  );
}
