import type { Metadata } from "next";
import type { ReactElement } from "react";
import { CodeTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/code` — the Monitors as code tab (55 §C.4). A static shell. */
export default function SettingsCodePage(): ReactElement {
  return <CodeTab />;
}
