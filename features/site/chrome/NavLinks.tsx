import type { ReactElement } from "react";
import { NAV_COPY, NAV_LINKS } from "./nav.data";

/**
 * 20 §3.3 — `nav.nav-links[aria-label="Main"]`, six bare anchors with **no whitespace between
 * them**; `.map` over an array is what guarantees that in JSX.
 *
 * Plain `<a>`, never `<Link>`: these are same-document hashes, and routing one would move the
 * router without moving the scroll position. No `aria-current` ships from the server —
 * `NavBehaviour` writes it after mount, and the hydration contract requires it absent (§7.3).
 */
export function NavLinks(): ReactElement {
  return (
    <nav className="nav-links" aria-label={NAV_COPY.mainLabel}>
      {NAV_LINKS.map((link) => (
        <a key={link.href} href={link.href}>
          {link.label}
        </a>
      ))}
    </nav>
  );
}
