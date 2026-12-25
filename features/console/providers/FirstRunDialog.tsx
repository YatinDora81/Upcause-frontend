"use client";

import { useEffect } from "react";
import { consoleStore } from "@/lib/store/consoleStore";

/** Module scope, not a ref: StrictMode remounts this component, the query string does not change. */
let captured = false;

/**
 * 52 §4.2 / §8 — `ui.first = param("url")`.
 *
 * Opening the console as `…?url=https://…` arms the "Your first monitor" flow for that address.
 * The read is `window.location.search` in a mount effect, never `useSearchParams()` during
 * render: under `cacheComponents` that would force the whole console shell out of the static
 * prerender (§7.2.5).
 *
 * This component arms the flag and stops there. The dialog it names is
 * `monitorForm(null, { target, name: hostOf(target) })` plus the immediate `requestSubmit()`,
 * and that form is stream F's `features/console/monitors/MonitorForm.tsx` — opening an empty
 * dialog here would burn the one-shot flag and make the specified flow unreachable once F
 * lands. See deviations.md 2026-12-25 §38 for the three lines F adds.
 */
export function FirstRunDialog(): null {
  useEffect(() => {
    if (captured) return;
    captured = true;
    const url = new URLSearchParams(window.location.search).get("url");
    if (url) consoleStore.setUi({ first: url });
  }, []);

  return null;
}
