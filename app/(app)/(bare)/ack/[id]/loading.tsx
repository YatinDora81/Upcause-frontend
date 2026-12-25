import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { IDS } from "@/lib/a11y/ids";

export default function AckLoading(): ReactElement {
  return (
    <main className="bare-in" id={IDS.main}>
      <Skeleton label="Loading this alert" width="260px" height="34px" />
      <Skeleton lines={2} />
      <Skeleton width="160px" height="38px" radius="var(--r2)" />
    </main>
  );
}
