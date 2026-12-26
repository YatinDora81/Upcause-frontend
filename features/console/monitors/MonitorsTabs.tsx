"use client";

import { Tabs, type TabItem } from "@/features/console/kit";
import type { ReactElement } from "react";

const TABS: readonly TabItem[] = [
  ["", "All monitors"],
  ["sites", "Sites"],
];

/** Design v4 §9 — All monitors / Sites. */
export function MonitorsTabs(): ReactElement {
  return <Tabs base="monitors" items={TABS} label="Monitors" />;
}
