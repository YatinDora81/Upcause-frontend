import type { Metadata } from "next";
import type { ReactElement } from "react";
import { TeamTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/**
 * `/settings` — the Team tab, and the fallback for an unknown slug (55 §C.1).
 *
 * A static shell: the `PageHead` and the tab strip are the layout's, and the whole body reads
 * the store client-side (§7.2), so there is nothing async here and nothing to await.
 */
export default function SettingsTeamPage(): ReactElement {
  return <TeamTab />;
}
