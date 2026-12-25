"use client";

import type { ReactElement } from "react";
import { Button, Icon } from "@/components/kit";
import { ThemeToggle } from "@/components/theme";
import { Breadcrumbs } from "./Breadcrumbs";
import { openPalette } from "./CommandPalette";
import { openDemoDialog } from "./DemoDialog";
import { SearchButton } from "./SearchButton";
import { toggleSidebar } from "./Sidebar";

/**
 * 52 §2 — `header.top`. Menu, breadcrumbs, palette, Demo, theme, in that order.
 *
 * `.menu-b` is `display:none` above 900px (50 §R3), so it ships on every render and the CSS,
 * not JavaScript, decides whether it is visible. The theme toggle uses the `(app)` label mode:
 * one static, state-free string (§4.5).
 */
export function TopBar(): ReactElement {
  return (
    <header className="top">
      <button
        className="iconb menu-b"
        type="button"
        aria-label="Open the menu"
        onClick={toggleSidebar}
      >
        <Icon name="menu" />
      </button>
      <Breadcrumbs />
      <SearchButton onClick={openPalette} />
      <Button label="Demo" kind="btn-t" small icon="play" onClick={openDemoDialog} />
      <ThemeToggle labelMode="static" />
    </header>
  );
}
