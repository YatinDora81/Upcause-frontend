"use client";

import { useEffect } from "react";
import { SIGNUP_URL } from "@/lib/config";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { START_FORMS } from "./start.copy";

/**
 * 31 §2.3 — every `[data-go]` "Start monitoring" link on the marketing page.
 *
 * Headless, and deliberately **one delegated listener** rather than a component wrapped around
 * each of the four CTAs (20 §8 sanctions this). The four live in the nav, the mobile menu, the
 * footer and the dock — all Server Components that already emit the valueless `data-go` hook —
 * so turning them into a client component each would ship the header and the footer as JS for
 * one click handler. A single bubble-phase listener on `document` reaches all of them, and new
 * ones, for free.
 *
 * Two modes, both from the source:
 *
 * - `SIGNUP_URL` set ⇒ rewrite each `href` and bind nothing; the links just navigate. No `?url=`
 *   is appended here, unlike the forms.
 * - `SIGNUP_URL` empty (shipped) ⇒ `preventDefault()`, scroll `#url-top` to the middle of the
 *   viewport, **then** focus it with `preventScroll` so the browser's own focus scroll does not
 *   fight the smooth one. Order matters.
 *
 * `href="#top"` stays the no-JS fallback, and the cleanup restores each original href so a
 * Strict Mode remount starts from the server's markup.
 */
export function StartLink(): null {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (SIGNUP_URL) {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-go]"));
      const before = links.map((link) => link.getAttribute("href"));
      links.forEach((link) => link.setAttribute("href", SIGNUP_URL));
      return () => {
        links.forEach((link, i) => {
          const href = before[i];
          if (href != null) link.setAttribute("href", href);
        });
      };
    }

    const onClick = (event: MouseEvent): void => {
      const from = event.target;
      if (!(from instanceof Element) || from.closest("[data-go]") === null) return;
      const field = document.getElementById(START_FORMS.top.inputId);
      if (field === null) return;
      event.preventDefault();
      field.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      field.focus({ preventScroll: true });
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [reduce]);

  return null;
}
