import type { ReactElement } from "react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme";
import { HOME_URL } from "@/lib/config";

/**
 * 52 §3 — `header.bare-top`. Brand and theme toggle only: no sidebar, no breadcrumb, no
 * palette button, no Demo. A Server Component; `ThemeToggle` is the one client leaf.
 */
export function BareHeader(): ReactElement {
  return (
    <header className="bare-top">
      <Brand href={HOME_URL} />
      <ThemeToggle labelMode="static" />
    </header>
  );
}
