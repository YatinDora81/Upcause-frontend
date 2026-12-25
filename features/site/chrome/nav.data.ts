export interface NavLink {
  readonly href: string;
  readonly label: string;
}

/**
 * 20 §3.3 — the six primary links, **order-locked**.
 *
 * The scroll-spy indexes into this array (32 §3.7), so a reorder silently moves
 * `aria-current`. Note two of the labels do not match their target id: "How it works" points at
 * `#demo` (the stage inside `#how`) and "Checks" points at `#coverage`.
 *
 * The mobile `.menu-panel` renders the same six, in the same order, and is deliberately **not**
 * tracked — `querySelectorAll` is scoped to `.nav-links a`.
 */
export const NAV_LINKS: readonly NavLink[] = [
  { href: "#demo", label: "How it works" },
  { href: "#channels", label: "Alerts" },
  { href: "#features", label: "Features" },
  { href: "#coverage", label: "Checks" },
  { href: "#setup", label: "Setup" },
  { href: "#faq", label: "FAQ" },
];

/** The brand link and every `[data-go]` CTA target the hero. */
export const TOP_HREF = "#top";

export const NAV_COPY = {
  mainLabel: "Main",
  menuLabel: "Menu",
  /** Both live in the DOM at once; `details.menu[open]` decides which one is exposed. */
  menuOpen: "Menu",
  menuClose: "Close",
  login: "Log in",
  start: "Start monitoring",
} as const;
