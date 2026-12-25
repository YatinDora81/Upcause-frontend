import type { Metadata } from "next";
import type { ReactElement } from "react";
import { OverviewView } from "@/features/console/insights";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/**
 * `/insights` — the Overview tab (55 §A.2).
 *
 * A static shell: the `PageHead` and the tab strip are the layout's, and the whole body reads
 * the store client-side (§7.2), so there is nothing async here and nothing to await.
 */
export default function InsightsOverviewPage(): ReactElement {
  return <OverviewView />;
}
