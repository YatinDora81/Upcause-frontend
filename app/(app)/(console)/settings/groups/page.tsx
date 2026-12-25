import type { Metadata } from "next";
import type { ReactElement } from "react";
import { GroupsTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/groups` — the Groups and tags tab (55 §C.8). A static shell. */
export default function SettingsGroupsPage(): ReactElement {
  return <GroupsTab />;
}
