"use client";

import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { SrOnly } from "@/components/a11y";
import { NAV_COPY } from "./nav.data";

export interface NavMenuProps {
  /** The panel contents, rendered on the server and handed in so they stay out of this chunk. */
  readonly children: ReactNode;
}

/**
 * 20 §3.6 / 31 §2.1 — the mobile disclosure.
 *
 * It stays a **native `<details>`**: opening and closing needs no JS, `aria-expanded` is the
 * browser's, and the `details.menu[open]` rules that swap the hamburger for an X and the
 * `.m-open` label for `.m-close` all key off the real attribute. React only adds the three
 * ways the source closes it again.
 *
 * Both document listeners are bubble phase on `document`, as authored — React's synthetic
 * events are delegated at the root container, so an outside click would never reach a
 * synthetic handler here. Escape deliberately does **not** return focus to the summary
 * (31 §2.1, preserved as-is).
 */
export function NavMenu({ children }: NavMenuProps): ReactElement {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const menu = ref.current;
      if (event.key === "Escape" && menu?.open === true) menu.open = false;
    };
    const onDocumentClick = (event: MouseEvent): void => {
      const menu = ref.current;
      if (menu?.open === true && !menu.contains(event.target as Node)) menu.open = false;
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onDocumentClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onDocumentClick);
    };
  }, []);

  return (
    <details
      className="menu"
      ref={ref}
      onClick={(event) => {
        // Any anchor in the panel closes it, including `/login` and the `#top` CTA.
        if ((event.target as Element).closest("a") !== null && ref.current !== null) {
          ref.current.open = false;
        }
      }}
    >
      {/* `.menu-btn` is the hamburger, drawn entirely in CSS; the primitive-class rule's
          `\bbtn\b` matches across the hyphen, which is the false positive disabled here. */}
      {/* eslint-disable-next-line no-restricted-syntax */}
      <summary className="menu-btn">
        <SrOnly className="m-open">{NAV_COPY.menuOpen}</SrOnly>
        <SrOnly className="m-close">{NAV_COPY.menuClose}</SrOnly>
      </summary>
      <nav className="menu-panel" aria-label={NAV_COPY.menuLabel}>
        {children}
      </nav>
    </details>
  );
}
