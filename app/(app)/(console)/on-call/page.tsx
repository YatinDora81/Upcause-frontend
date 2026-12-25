import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

/** 52 §4.2 — every tab of a section titles itself from the section, not the tab. */
export const metadata: Metadata = { title: LABEL["on-call"] };

/** `/on-call` — the Schedules tab. Stream G replaces this one file with `<SchedulesView/>` (54 §10.2). */
export default function SchedulesPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Schedules" description="Coming soon in this build." />
    </Box>
  );
}
