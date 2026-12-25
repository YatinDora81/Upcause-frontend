/**
 * The document ids the design's markup, CSS and ARIA wiring depend on (§4.10).
 * These are a contract with the ported stylesheets — they are never generated,
 * never prefixed and never used twice in one document.
 */
export const IDS = {
  /** Skip-link target. `<main id="main">` on both surfaces. */
  main: "main",
  /** `(site)` live region: `<p class="sr" id="live" role="status">`, SSR-empty. */
  live: "live",
  /** `(app)` toast host: `role="status" aria-live="polite"`, SSR-empty. */
  toasts: "toasts",
  /** The single `<dialog id="dlg" aria-labelledby="dlg-t">`. */
  dialog: "dlg",
  /** The `<h2>` inside `.dh` that `aria-labelledby` points at. */
  dialogTitle: "dlg-t",
  /** The console sidebar; Escape removes its `open` class. */
  sidebar: "side",
  /** Command-palette input. Its id is load-bearing: the keydown router matches on it. */
  paletteQuery: "pal-q",
  /** Command-palette result list. */
  paletteList: "pal-l",
} as const;

export type ElementId = (typeof IDS)[keyof typeof IDS];

/** `#main` for a skip link or an `href`-based jump. */
export const anchor = (id: ElementId): string => `#${id}`;
