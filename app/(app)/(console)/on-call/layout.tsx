import type { ReactElement } from "react";
import { PageHead, Tabs, type TabItem } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

/** 52 §1.12 — `tabs("on-call", [["", "Schedules"], ["policies", …], ["contacts", …]], r.a)`. */
const TABS: readonly TabItem[] = [
  ["", "Schedules"],
  ["policies", "Escalation policies"],
  ["contacts", "My contacts"],
];

/**
 * The On-call section frame: the page header and the tab strip, shared by all three tabs.
 * A Server Component — `Tabs` is the one client leaf, because `aria-current="page"` can only
 * be derived from `usePathname()`.
 */
export default function OnCallLayout({ children }: LayoutProps<"/on-call">): ReactElement {
  return (
    <>
      <PageHead title={LABEL["on-call"]} />
      <Tabs base="on-call" items={TABS} />
      {children}
    </>
  );
}
