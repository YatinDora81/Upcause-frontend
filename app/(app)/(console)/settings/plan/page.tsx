import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PlanTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/plan` — the Plan and usage tab (55 §C.7). A static shell. */
export default function SettingsPlanPage(): ReactElement {
  return <PlanTab />;
}
