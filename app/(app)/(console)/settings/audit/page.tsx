import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/audit` — placeholder. Stream H replaces this one file with `<AuditTab/>` (55 §C.5). */
export default function AuditPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Audit log" description="Coming soon in this build." />
    </Box>
  );
}
