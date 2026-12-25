import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SchedulesView } from "@/features/console/oncall";
import { LABEL } from "@/lib/constants/nav";

/** 52 §4.2 — every tab of a section titles itself from the section, not the tab. */
export const metadata: Metadata = { title: LABEL["on-call"] };

/** `/on-call` — the Schedules tab (54 §10.2). A static shell; the body reads the store (§7.2). */
export default function SchedulesPage(): ReactElement {
  return <SchedulesView />;
}
