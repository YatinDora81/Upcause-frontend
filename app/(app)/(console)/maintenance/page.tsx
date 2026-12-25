import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.maintenance };

/** `/maintenance` — placeholder. Stream G replaces this one file with `<MaintenanceView/>` (54 §11.2). */
export default function MaintenancePage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.maintenance} />
      <Box as="section">
        <EmptyState title={LABEL.maintenance} description="Coming soon in this build." />
      </Box>
    </>
  );
}
