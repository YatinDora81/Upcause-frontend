import type { ReactElement, ReactNode } from "react";
import type { ConsoleIconName } from "@/components/kit";

/**
 * 50 §6.2, verbatim and in source order. Keyed by icon name rather than written out as flat
 * JSX so that a missing symbol is a type error instead of a blank icon at runtime.
 *
 * Twenty of these are byte-identical to the marketing sprite; the eight that differ are
 * `pulse gear search plus x menu copy out` here against `user team vol list globe window key
 * branch` there. Neither surface loads the other's sprite, so neither union is a superset.
 */
const SYMBOLS: Readonly<Record<ConsoleIconName, ReactNode>> = {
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
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M15.5 5.6a3.2 3.2 0 0 1 0 5.8M18 14a6.2 6.2 0 0 1 3.5 5.5" />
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
  pulse: (
    <>
      <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
    </>
  ),
  gear: (
    <>
      <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
      <circle cx="15" cy="7" r="2.5" />
      <circle cx="9" cy="17" r="2.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  x: (
    <>
      <path d="M6 6l12 12M18 6 6 18" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  out: (
    <>
      <path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9" />
    </>
  ),
  card: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
      <path d="M3.5 10.5h17M7 14.5h3" />
    </>
  ),
  storm: (
    <>
      <path d="M7 16.5a4.5 4.5 0 0 1 .6-8.96A5.5 5.5 0 0 1 18.2 9 3.8 3.8 0 0 1 17.5 16.5M12.5 12l-2.5 4h3.5L11 20" />
    </>
  ),
};

/**
 * The console sprite (50 §6.1). Rendered once per document, before any `<use href="#i-…">`.
 * All four root attributes are load-bearing: without them it takes layout space or is announced.
 */
export function ConsoleSprite(): ReactElement {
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
