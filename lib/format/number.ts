/**
 * Number output is pinned to `en-US` (§7.3). `1000` must render as `1,000`, not `1.000`,
 * on both the server and every visitor's machine.
 */
export const NUMBER_LOCALE = "en-US";

/** `pct(99.987)` → `"99.99%"`. Null / NaN render as the em dash `"—"`, as in the source. */
export const pct = (n: number | null | undefined, d = 2): string =>
  n == null || Number.isNaN(n) ? "—" : n.toFixed(d) + "%";

/** Check interval, in seconds: `30` → `"30 s"`, `90` → `"1.5 min"`, `86400` → `"24 h"`. */
export const every = (s: number): string =>
  s < 60
    ? s + " s"
    : s < 3600
      ? +(s / 60).toFixed(1) + " min"
      : s <= 86400
        ? +(s / 3600).toFixed(1) + " h"
        : +(s / 86400).toFixed(1) + " days";

/** Exactly two decimals: `money(1240)` → `"$1,240.00"`. */
export const money = (n: number): string =>
  "$" + n.toLocaleString(NUMBER_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Whole dollars: `usd(12000)` → `"$12,000"`. */
export const usd = (n: number): string => "$" + Math.round(n).toLocaleString(NUMBER_LOCALE);

/**
 * Grouped integer, no currency: `num(1000)` → `"1,000"`.
 * Every bare `toLocaleString()` in the source (plan limits, `c.total + " ms"`, counters) goes
 * through this, so none of them can drift with the visitor's locale.
 */
export const num = (n: number): string => n.toLocaleString(NUMBER_LOCALE);
