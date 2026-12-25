import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL["on-call"] };

/** `/on-call/policies` — placeholder. Stream G replaces this one file with `<PoliciesView/>` (54 §10.3). */
export default function PoliciesPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Escalation policies" description="Coming soon in this build." />
    </Box>
  );
}
