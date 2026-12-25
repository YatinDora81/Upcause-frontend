import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SsoTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/sso` — the Single sign-on tab (55 §C.5). A static shell. */
export default function SettingsSsoPage(): ReactElement {
  return <SsoTab />;
}
