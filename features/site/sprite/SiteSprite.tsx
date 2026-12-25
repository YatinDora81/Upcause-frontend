import type { ReactElement, ReactNode } from "react";
import type { SiteIconName } from "@/components/kit";

/**
 * 20 §2.4, verbatim and in source order. Keyed by icon name rather than written out as flat
 * JSX so that a missing symbol is a type error instead of a blank icon at runtime.
 *
 * The authored file carries a comment here: an icon marked data-logo="slack" (or discord,
 * whatsapp, telegram, gmail) is swapped for the real logo file once that file has loaded.
 * That swap is the consumer's job; these are the plain glyphs it starts from.
 */
const SYMBOLS: Readonly<Record<SiteIconName, ReactNode>> = {
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="m4.5 8.5 7.5 5 7.5-5" />
    </>
  ),
  hash: (
    <>
      <path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9.5H20M4 14.5h15.5" />
    </>
  ),
  headset: (
    <>
      <path d="M5 13v-1a7 7 0 0 1 14 0v1" />
      <rect x="3.5" y="13" width="3.5" height="5.5" rx="1.5" />
      <rect x="17" y="13" width="3.5" height="5.5" rx="1.5" />
    </>
  ),
  bell: (
    <>
      <path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  bubble: (
    <>
      <path d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L7 20v-3.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5Z" />
    </>
  ),
  phone: (
    <>
      <path d="M8.6 4.5H6.5a2 2 0 0 0-2 2.2c.5 6.6 5.7 11.8 12.3 12.3a2 2 0 0 0 2.2-2v-2.1a1.5 1.5 0 0 0-1.1-1.45l-2.6-.75a1.5 1.5 0 0 0-1.5.4l-.9.9a9.5 9.5 0 0 1-4.4-4.4l.9-.9a1.5 1.5 0 0 0 .4-1.5l-.75-2.6A1.5 1.5 0 0 0 8.6 4.5Z" />
    </>
  ),
  hook: (
    <>
      <path d="M9 7.5H7.5a4.5 4.5 0 0 0 0 9H9M15 7.5h1.5a4.5 4.5 0 0 1 0 9H15M8.5 12h7" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M15.5 5.6a3.2 3.2 0 0 1 0 5.8M18 14a6.2 6.2 0 0 1 3.5 5.5" />
    </>
  ),
  team: (
    <>
      <circle cx="12" cy="8" r="3" />
      <path d="M6 19.5a6 6 0 0 1 12 0M5.5 6.2a2.6 2.6 0 0 0 0 4.9M2.5 17.5a4.5 4.5 0 0 1 2.4-3.6M18.5 6.2a2.6 2.6 0 0 1 0 4.9M21.5 17.5a4.5 4.5 0 0 0-2.4-3.6" />
    </>
  ),
  check: (
    <>
      <path d="M4.5 12.5 9.5 17.5 19.5 7" />
    </>
  ),
  play: (
    <>
      <path d="M8 5.5v13l10.5-6.5z" />
    </>
  ),
  vol: (
    <>
      <path d="M4.5 9.5v5h3l4.5 3.5v-12L7.5 9.5z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </>
  ),
  moon: (
    <>
      <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
    </>
  ),
  send: (
    <>
      <path d="M20 4 3.5 10.5l6.5 3 3 6.5zM10 13.5 20 4" />
    </>
  ),
  list: (
    <>
      <path d="M8.5 7h11M8.5 12h11M8.5 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5Z" />
    </>
  ),
  code: (
    <>
      <path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5M13.5 5l-3 14" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  window: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <path d="M3.5 9.5h17" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19.5h16M7 16v-4M12 16V7M17 16V9.5" />
    </>
  ),
  page: (
    <>
      <path d="M7 3.5h7l4.5 4.5v10a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5Z" />
      <path d="M13.5 3.5v5h5M8.5 13h7M8.5 16.5H13" />
    </>
  ),
  plug: (
    <>
      <path d="M9 3.5v4M15 3.5v4M6.5 7.5h11V11a5.5 5.5 0 0 1-11 0zM12 16.5v4" />
    </>
  ),
  spark: (
    <>
      <path d="m12 4 1.8 4.7 4.7 1.8-4.7 1.8L12 17l-1.8-4.7-4.7-1.8 4.7-1.8zM18.5 15.5v4M16.5 17.5h4" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="3.5" />
      <path d="m10.5 12.5 8.5-8.5M15.5 7.5 18 10" />
    </>
  ),
  branch: (
    <>
      <circle cx="7" cy="6" r="2.2" />
      <circle cx="7" cy="18" r="2.2" />
      <circle cx="17" cy="9" r="2.2" />
      <path d="M7 8.2v7.6M17 11.2c0 3-4 3.3-7.8 4.4" />
    </>
  ),
};

/**
 * The marketing sprite (20 §2.1). Rendered once per document, before any `<use href="#i-…">`.
 * All four root attributes are load-bearing: without them it takes layout space or is announced.
 */
export function SiteSprite(): ReactElement {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      {Object.entries(SYMBOLS).map(([name, glyph]) => (
        <symbol key={name} id={`i-${name}`} viewBox="0 0 24 24">
          {glyph}
        </symbol>
      ))}
    </svg>
  );
}
