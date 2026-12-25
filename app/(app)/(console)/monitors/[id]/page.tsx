import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.monitors };

/**
 * `/monitors/[id]` — placeholder. Stream F replaces this one file with `<MonitorDetailView/>`
 * (53 §6).
 *
 * The page **does not await `params`** and takes no props: §3's route map and §7.2.3 make the
 * console detail routes fully static, with the client view reading the id from `useParams()`.
 * Awaiting here would turn the whole shell into a request-time render.
 */
export default function MonitorDetailPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.monitors} />
      <Box as="section">
        <EmptyState title="Monitor" description="Coming soon in this build." />
      </Box>
    </>
  );
}
