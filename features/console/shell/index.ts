/**
 * The console frame: everything `app/(app)/(console)/layout.tsx` and `app/(app)/(bare)/layout.tsx`
 * mount, plus the two dialog openers the top bar wires up. A fixed set in one chunk, like
 * `features/console/overlays/` — see deviations.md 2026-12-25 §24 and §36.
 */

export { Sidebar, closeSidebar, toggleSidebar } from "./Sidebar";
export { Banners } from "./Banners";
export { Scrim } from "./Scrim";
export { TopBar } from "./TopBar";
export { Breadcrumbs } from "./Breadcrumbs";
export { SearchButton, type SearchButtonProps } from "./SearchButton";
export { CommandPalette, openPalette } from "./CommandPalette";
export { DemoDialog, openDemoDialog } from "./DemoDialog";
export { BareHeader } from "./BareHeader";
