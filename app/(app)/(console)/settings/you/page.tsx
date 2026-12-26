import type { Metadata } from "next";
import type { ReactElement } from "react";
import { YouTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/you` — how you are told, and who you are. A static shell. */
export default function SettingsYouPage(): ReactElement {
  return <YouTab />;
}
