"use client";

import { useEffect } from "react";
import { useFirstScreenFit } from "./useFirstScreenFit";

/** A section is on screen once its top is 40 % of the way down the viewport (32 §3.2). */
const LINE = 0.4;

/**
 * 32 §3 — the nav's two runtime states, plus the first-screen fit.
 *
 * Headless on purpose. `SiteNav`, `NavLinks` and `NavEndCtas` stay Server Components and this
 * writes `is-scrolled` and `aria-current` straight onto their DOM, exactly as the source
 * script does. Lifting either into React state would turn the whole header into a client
 * component for two attributes that change on scroll, and the page strangers load would pay
 * for it in JS.
 *
 * Both writes are therefore invisible to React, which never re-renders this subtree — no
 * reconciliation can clobber them. The server output has neither attribute (§7.3), and the
 * cleanup removes both so a Strict Mode remount starts from the same state.
 */
export function NavBehaviour(): null {
  useFirstScreenFit();

  useEffect(() => {
    const nav = document.querySelector(".nav");
    if (!nav) return;

    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>(".nav-links a"));
    const targets = links.map((a) =>
      document.getElementById((a.getAttribute("href") ?? "").slice(1)),
    );

    // -2, not -1: the first read must run even when nothing is active yet (32 §3.8).
    let active = -2;
    let raf = 0;

    const read = (): void => {
      raf = 0;
      const line = window.innerHeight * LINE;
      let cur = -1;
      for (let i = 0; i < targets.length; i += 1) {
        const target = targets[i];
        if (target && target.getBoundingClientRect().top <= line) cur = i;
      }

      // Before the early return, so the glass still fades when the section does not change.
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
      if (cur === active) return;
      active = cur;

      links.forEach((a, i) => {
        // `location`, not `page`: these are positions within this document. The CSS matches on
        // attribute presence, so an inactive link must have it removed, never set to "false".
        if (i === cur) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    };

    const queue = (): void => {
      if (!raf) raf = requestAnimationFrame(read);
    };

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    read();

    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (raf) cancelAnimationFrame(raf);
      nav.classList.remove("is-scrolled");
      links.forEach((a) => a.removeAttribute("aria-current"));
    };
  }, []);

  return null;
}
