import type { ReactElement } from "react";
import { PageHead, Tabs, type TabItem } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

/** 52 §1.12 — `tabs("insights", [["", "Overview"], ["trends", …], ["map", …], ["reports", …]], r.a)`. */
const TABS: readonly TabItem[] = [
  ["", "Overview"],
  ["trends", "Trends"],
  ["map", "World map"],
  ["reports", "Reports"],
];

/** The Insights section frame. `Tabs` is the one client leaf — see `on-call/layout.tsx`. */
export default function InsightsLayout({ children }: LayoutProps<"/insights">): ReactElement {
  return (
    <>
      <PageHead title={LABEL.insights} />
      <Tabs base="insights" items={TABS} />
      {children}
    </>
  );
}
