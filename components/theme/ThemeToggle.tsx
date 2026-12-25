"use client";

import { useEffect, useSyncExternalStore, type ReactElement } from "react";
import { Icon } from "@/components/kit";
import {
  DEFAULT_THEME,
  LABEL_STATIC,
  THEME_ATTR,
  labelFor,
  metaColor,
  readTheme,
  toggleTheme,
  type Theme,
} from "@/lib/theme/theme";

/**
 * `(site)` SSRs `"Switch to the light theme"` and rewrites it on mount to match the theme the
 * pre-paint script actually chose; `(app)` ships one state-free label and never rewrites (§4.5).
 */
export type ThemeLabelMode = "rewriting" | "static";

export interface ThemeToggleProps {
  readonly labelMode: ThemeLabelMode;
  /** A's button is `#theme`; B's has no id. Nothing in the ported CSS keys off it. */
  readonly id?: string;
}

/**
 * `data-theme` on `<html>` is the store, and the pre-paint script is the writer React does not
 * control — so it is read with `useSyncExternalStore` rather than mirrored into state. That is
 * also what keeps the SSR label honest: `getServerSnapshot` returns the attribute the layouts
 * actually render, and React re-renders once after hydration if the script chose otherwise.
 */
const subscribe = (onStoreChange: () => void): (() => void) => {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [THEME_ATTR],
  });
  return () => observer.disconnect();
};

const getServerSnapshot = (): Theme => DEFAULT_THEME;

/**
 * 31 §5.1 / 52 §4.x — the `.theme` button.
 *
 * Both glyphs are always in the DOM; `html[data-theme="light"] .t-sun, html:not(…) .t-moon`
 * picks one. Rendering only the active glyph would be a hydration mismatch, because the server
 * cannot know what the pre-paint script resolved.
 *
 * No `aria-pressed`: the state lives entirely in the label wording, and a toggle button with a
 * changing label must not also carry a pressed state.
 */
export function ThemeToggle({ labelMode, id }: ThemeToggleProps): ReactElement {
  const theme = useSyncExternalStore(subscribe, readTheme, getServerSnapshot);
  const label = labelMode === "static" ? LABEL_STATIC : labelFor(theme);

  // The source's `paint()` on init. The bootstrap script sets `data-theme` but never touches the
  // meta tag, so a visitor with `"light"` in storage would otherwise land on a dark theme-color.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", metaColor(theme));
  }, [theme]);

  return (
    <button
      className="theme"
      id={id}
      type="button"
      aria-label={label}
      onClick={() => {
        toggleTheme();
      }}
    >
      <Icon name="sun" className="t-sun" />
      <Icon name="moon" className="t-moon" />
    </button>
  );
}
