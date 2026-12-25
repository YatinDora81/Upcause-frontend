import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.incidents };

/**
 * `/incidents/[id]` — placeholder. Stream F replaces this one file with `<IncidentDetailView/>`
 * (53 §8). No `params`: the client view reads the id with `useParams()` (§7.2.3).
 */
export default function IncidentDetailPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.incidents} />
      <Box as="section">
        <EmptyState title="Incident" description="Coming soon in this build." />
      </Box>
    </>
  );
}
