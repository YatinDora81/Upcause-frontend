"use client";

import type { ReactElement } from "react";
import { closeSidebar } from "./Sidebar";

/**
 * 50 §3.1 / §R3 — the mobile drawer's dimmer.
 *
 * It **must be the immediate next DOM sibling of `.side`**: the only rule that ever shows it is
 * the adjacent-sibling selector `.side.open+.scrim`. No wrapper may come between them.
 *
 * `aria-hidden` because it is decorative and duplicative: the keyboard route out of the open
 * drawer is Escape, which `Sidebar` binds.
 */
export function Scrim(): ReactElement {
  return <div className="scrim" aria-hidden="true" onClick={closeSidebar} />;
}
