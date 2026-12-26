import type { ReactElement } from "react";
import { PageHead, Tabs, type TabItem } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

/** Design v4 §19 — Team, You, Billing, Security, Audit log. */
const TABS: readonly TabItem[] = [
  ["", "Team"],
  ["you", "You"],
  ["billing", "Billing"],
  ["security", "Security"],
  ["audit", "Audit log"],
];

/** The Settings section frame. `Tabs` is the one client leaf — see `on-call/layout.tsx`. */
export default function SettingsLayout({ children }: LayoutProps<"/settings">): ReactElement {
  return (
    <>
      <PageHead title={LABEL.settings} />
      <Tabs base="settings" items={TABS} />
      {children}
    </>
  );
}
