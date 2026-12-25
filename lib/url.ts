/**
 * The ONE start-URL validator (31 §3.3). The page forms and the capture-phase signup opener
 * both import it; the regex must never be duplicated, because the two paths have to agree
 * byte-for-byte or the dialog and the inline error disagree about the same input.
 */

/** At least one dot, no empty label, no whitespace in a label. Rejects `localhost`, `a..b`, `[::1]`. */
export const HOSTNAME_RE = /^[^\s.]+(\.[^\s.]+)+$/;

export const NOT_AN_ADDRESS =
  "That does not look like an address. Try something like your-site.com.";

export const NOT_CONNECTED =
  "This form is not connected yet. Set SIGNUP_URL in the page script to your sign-up page.";

export type StartUrl = { readonly ok: true; readonly url: URL } | { readonly ok: false };

export function normaliseStartUrl(raw: string): StartUrl {
  let value = raw.trim();
  if (value && !/^https?:\/\//i.test(value)) value = "https://" + value;

  let target: URL | null = null;
  try {
    target = new URL(value);
  } catch {
    target = null;
  }

  if (!target || !HOSTNAME_RE.test(target.hostname)) return { ok: false };
  return { ok: true, url: target };
}

/** `SIGNUP_URL + ("?" | "&") + "url=" + encodeURIComponent(target.href)` — 31 §3.3 step 7. */
export const withStartUrl = (signupUrl: string, target: URL): string =>
  signupUrl + (signupUrl.includes("?") ? "&" : "?") + "url=" + encodeURIComponent(target.href);
