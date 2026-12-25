export type Theme = "dark" | "light";

/** Shared by both surfaces, so a choice made on the marketing site carries into the console. */
export const THEME_KEY = "upcause-theme";

/** What a first-time visitor gets. Both reference files ship `"dark"` (00 §3.3). */
export const DEFAULT_THEME: Theme = "dark";

/** The single attribute every `html[data-theme="light"] …` selector keys off. */
export const THEME_ATTR = "data-theme";

export const META_DARK = "#0a0a0a";
export const META_LIGHT = "#f5f5f4";

/** `(site)`: the label is rewritten on mount to match the real theme. */
export const LABEL_TO_LIGHT = "Switch to the light theme";
export const LABEL_TO_DARK = "Switch to the dark theme";
/** `(app)`: one static, state-free label (§4.5). */
export const LABEL_STATIC = "Switch between the dark and the light theme";

export const metaColor = (theme: Theme): string => (theme === "light" ? META_LIGHT : META_DARK);

export const labelFor = (theme: Theme): string =>
  theme === "light" ? LABEL_TO_DARK : LABEL_TO_LIGHT;

/**
 * Verbatim toggle rule: the next value is `"dark"` **only** when the current attribute is
 * literally `"light"`. Absent or garbage → `"light"`, so a page with no attribute behaves as dark.
 */
export const nextTheme = (current: string | null): Theme =>
  current === "light" ? "dark" : "light";

/** Browser-only. Never call during render — the pre-paint script owns the attribute until mount. */
export const readTheme = (): Theme =>
  document.documentElement.getAttribute(THEME_ATTR) === "light" ? "light" : "dark";

/**
 * Browser-only. Writes the attribute, the `<meta name="theme-color">` content and storage,
 * in that order. The storage write is the only one that can throw.
 */
export function setTheme(next: Theme): void {
  document.documentElement.setAttribute(THEME_ATTR, next);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", metaColor(next));
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // private mode: the choice lasts for this visit only
  }
}

/** Reads the live attribute, flips it, persists, and returns the theme now in effect. */
export function toggleTheme(): Theme {
  const next = nextTheme(document.documentElement.getAttribute(THEME_ATTR));
  setTheme(next);
  return next;
}
