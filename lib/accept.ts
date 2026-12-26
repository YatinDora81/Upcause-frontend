/**
 * Accepted HTTP status codes, from design v4 §10.
 *
 * Single codes and ranges from 100 to 599, such as `"200-299,301"`. Empty means `200-399`.
 * No code is special: 403 and 429 fail unless they are listed.
 */

export type AcceptRange = readonly [from: number, to: number];

export const parseAccept = (s: string | undefined): readonly AcceptRange[] | null => {
  const out: AcceptRange[] = [];
  for (const part of ((s || "").trim() || "200-399").split(",")) {
    const m = /^\s*(\d{3})(?:\s*-\s*(\d{3}))?\s*$/.exec(part);
    if (!m) return null;
    const a = Number(m[1]);
    const b = Number(m[2] || m[1]);
    if (a < 100 || b > 599 || a > b) return null;
    out.push([a, b]);
  }
  return out.sort((x, y) => x[0] - y[0]);
};

export const normAccept = (s: string | undefined): string =>
  (parseAccept(s) || [[200, 399]]).map(([a, b]) => (a === b ? String(a) : `${a}-${b}`)).join(",");

export const accepts = (s: string | undefined, code: number): boolean =>
  (parseAccept(s) || [[200, 399]]).some(([a, b]) => code >= a && code <= b);

/** `shop.example.com` from an https URL; empty when the address is not a host. */
export const bareHost = (u: string): string =>
  u
    .replace(/^https?:\/\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .toLowerCase();

/**
 * The registered domain behind a host: `shop.example.com` → `example.com`,
 * `shop.example.co.uk` → `example.co.uk`. The API uses the public suffix list; this short
 * rule is enough for the demo, as in the source.
 */
export const regDomain = (host: string): string => {
  const p = host.split(".");
  return p.slice(/^(co|com|org|net|gov|ac)\.[a-z]{2}$/.test(p.slice(-2).join(".")) ? -3 : -2).join(".");
};
