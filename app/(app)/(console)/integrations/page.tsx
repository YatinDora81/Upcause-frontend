import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.integrations };

/** `/integrations` — placeholder. Stream G replaces this one file with `<IntegrationsView/>` (54 §11.1). */
export default function IntegrationsPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.integrations} />
      <Box as="section">
        <EmptyState title={LABEL.integrations} description="Coming soon in this build." />
      </Box>
    </>
  );
}
