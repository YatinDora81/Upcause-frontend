"use client";

import { useEffect } from "react";
import { ROUTES } from "@/lib/constants/routes";
import { normaliseStartUrl } from "@/lib/url";

export interface StartContext {
  /** `target.href` — the normalised, absolute URL. */
  readonly url: string;
  readonly host: string;
}

export interface AuthOpenersProps {
  readonly onLogin: () => void;
  readonly onStart: (context: StartContext) => void;
}

/**
 * 40 §4.3 — the progressive-enhancement escape hatch. Without `showModal()` there is no modal,
 * no backdrop and no focus trap, so the feature steps aside and `/login` navigates for real.
 */
export const canShowModal = (): boolean =>
  typeof HTMLDialogElement === "function" &&
  typeof HTMLDialogElement.prototype.showModal === "function";

/**
 * 40 §4.13 — the two document-level listeners that open the dialog. Renders nothing.
 *
 * Delegation is kept rather than replaced by `onClick` props, because both entry points are
 * spread across subtrees this feature does not own: every "Log in" link in the nav, the menu
 * panel and the footer, and both `form[data-start]`s (the hero's and `#tonight`'s).
 *
 * Two departures from the source, both forced by React:
 *
 * 1. The click listener is registered in the **capture** phase, not the bubble phase. `next/link`
 *    has its own click handler that routes and calls `preventDefault()`; from the bubble phase
 *    the source's `e.defaultPrevented` guard would see that and stand down, and the dialog would
 *    never open. Capturing first keeps the guards meaningful and leaves the event to bubble, so
 *    the nav panel still closes itself on the same click.
 * 2. `stopPropagation()` on the submit is what the source already does, and here it is also what
 *    stops React dispatching `onSubmit` to `UrlStartForm` — React's own listener sits on the
 *    document, so the event never reaches it. A hostname that does not validate returns
 *    **without** preventing anything, and that form prints its own error (31 §3.5).
 */
export function AuthOpeners({ onLogin, onStart }: AuthOpenersProps): null {
  useEffect(() => {
    if (!canShowModal()) return;

    const open = (event: MouseEvent): void => {
      // A modified or non-primary click still opens a real tab.
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(`a[href="${ROUTES.login}"]`) === null) return;
      event.preventDefault();
      onLogin();
    };

    document.addEventListener("click", open, true);
    return () => document.removeEventListener("click", open, true);
  }, [onLogin]);

  useEffect(() => {
    if (!canShowModal()) return;

    const start = (event: SubmitEvent): void => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches("form[data-start]")) return;

      const field = form.elements.namedItem("url");
      const target = normaliseStartUrl(field instanceof HTMLInputElement ? field.value : "");
      if (!target.ok) return;

      event.preventDefault();
      event.stopPropagation();

      // 40 §4.13 — the form's own message is cleared on the way through. React still owns this
      // node; it is only ever written again when the form's own state changes, which cannot
      // happen while its submit handler is the one being pre-empted.
      const message = form.querySelector(".join-msg");
      if (message !== null) {
        message.textContent = "";
        message.classList.remove("err");
      }

      onStart({ url: target.url.href, host: target.url.hostname });
    };

    document.addEventListener("submit", start, true);
    return () => document.removeEventListener("submit", start, true);
  }, [onStart]);

  return null;
}
