import type { Metadata } from "next";
import type { ReactElement } from "react";
import { KeysTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/keys` — the API keys tab (55 §C.3). A static shell; the body reads the store. */
export default function SettingsKeysPage(): ReactElement {
  return <KeysTab />;
}
