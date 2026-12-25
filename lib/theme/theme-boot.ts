import { DEFAULT_THEME, THEME_KEY } from "./theme";

/**
 * The pre-paint theme bootstrap (00 §3), as ONE string with ONE definition.
 *
 * Both root layouts inline this through `<ThemeScript />` as a raw
 * `<script dangerouslySetInnerHTML>` that is the first child of `<head>`, before the stylesheet.
 * Never a `useEffect`: that runs after paint and reintroduces the flash of the wrong theme.
 * `<html>` therefore needs `suppressHydrationWarning`, because this script mutates attributes
 * and classes React owns.
 *
 * `(site)` passes `hero: "pixel"`, which appends the two A-only lines — `data-hero="pixel"` and
 * `classList.add("js")` — so the `html:not(.js)` rules keep working verbatim. `(app)` does not.
 */
const BODY: readonly string[] = [
  "(function () {",
  `  var THEME = ${JSON.stringify(DEFAULT_THEME)};   /* what a first-time visitor gets: "dark", "light", or "auto" to follow their device */`,
  "  var root = document.documentElement, t = THEME;",
  `  try { var saved = localStorage.getItem(${JSON.stringify(THEME_KEY)}); if (saved === "dark" || saved === "light") t = saved; } catch (e) {}`,
  '  if (t === "auto") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";',
  '  root.setAttribute("data-theme", t);',
];

/** `(site)` only. The marketing page ships the pixel hero and the progressive-enhancement flag. */
const HERO: readonly string[] = [
  '  root.setAttribute("data-hero", "pixel");   /* this page ships the pixel hero only */',
  '  root.classList.add("js");',
];

export type HeroFlag = "pixel";

export const themeBootScript = (hero?: HeroFlag): string =>
  [...BODY, ...(hero === "pixel" ? HERO : []), "})();"].join("\n");

/** The `(app)` variant, precomputed. `(site)` calls `themeBootScript("pixel")`. */
export const THEME_BOOT_SCRIPT: string = themeBootScript();
