import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/plan` — placeholder. Stream H replaces this one file with `<PlanTab/>` (55 §C.7). */
export default function PlanPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Plan and usage" description="Coming soon in this build." />
    </Box>
  );
}
