import type { Metadata } from "next";
import type { ReactElement } from "react";
import { ReportsView } from "@/features/console/insights";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/** `/insights/reports` — a static shell; the schedule list is a client read (55 §A.5). */
export default function ReportsPage(): ReactElement {
  return <ReportsView />;
}
