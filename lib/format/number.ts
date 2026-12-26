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
 * Whole rupees, pinned to `en-IN`: `inr(2499)` → `"₹2,499"`.
 * The console source writes prices with `CURRENCY` + `LOCALE`; this is that pair.
 */
export const inr = (n: number): string => "₹" + Math.round(n).toLocaleString("en-IN");

/** Delivery time: `900` → `"900 ms"`, `2600` → `"2.6 s"`. */
export const secs = (ms: number): string =>
  ms < 1000 ? ms + " ms" : (ms / 1000).toFixed(1) + " s";

/** Audit / evidence retention as the plans table writes it. */
export const keep = (d: number): string =>
  d >= 730 ? "2 years" : d >= 365 ? "1 year" : d + " days";

/**
 * Grouped integer, no currency: `num(1000)` → `"1,000"`.
 * Every bare `toLocaleString()` in the source (plan limits, `c.total + " ms"`, counters) goes
 * through this, so none of them can drift with the visitor's locale.
 */
export const num = (n: number): string => n.toLocaleString(NUMBER_LOCALE);
