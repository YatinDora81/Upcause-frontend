import type { ReactElement } from "react";
import { PageHead, Tabs, type TabItem } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

/** 52 §1.12 — the seven Settings tabs, in the source's order. */
const TABS: readonly TabItem[] = [
  ["", "Team"],
  ["keys", "API keys"],
  ["code", "Monitors as code"],
  ["sso", "Single sign-on"],
  ["audit", "Audit log"],
  ["plan", "Plan and usage"],
  ["groups", "Groups and tags"],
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
