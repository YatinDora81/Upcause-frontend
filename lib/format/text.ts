import { CAUSE, type CauseCode } from "@/lib/constants/domain";

export const cap = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

/** First word of a name. */
export const first = (name: string | null | undefined): string => (name || "").split(" ")[0] ?? "";

/** `"Ada Lovelace"` → `"AL"`; a single word → its first two letters, upper-cased. */
export const initials = (name: string): string => {
  const w = name.trim().split(/\s+/);
  const pair =
    w.length > 1 ? (w[0] ?? "").charAt(0) + (w[w.length - 1] ?? "").charAt(0) : name.slice(0, 2);
  return pair.toUpperCase();
};

/** Strips the scheme and everything from the first `/`, `?` or `#`. Does not lower-case. */
export const hostOf = (u: string): string => u.replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "");

/** Handles the open-ended `http_<status>` family that is not in `CAUSE`; unknown codes fall through raw. */
export const causeWords = (c: string): string =>
  (Object.hasOwn(CAUSE, c) ? CAUSE[c as CauseCode] : undefined) ??
  (/^http_/.test(c) ? "answered with status " + c.slice(5) : c);

export interface ErrWordCheck {
  /** HTTP status, when the protocol produced one. */
  readonly code?: number | null;
  /** The raw cause code, e.g. `"timeout"`. */
  readonly error: string;
}

/** `"HTTP 502"`, or the raw cause code when there is no status. */
export const errWord = (c: ErrWordCheck): string => (c.code ? "HTTP " + c.code : c.error);
