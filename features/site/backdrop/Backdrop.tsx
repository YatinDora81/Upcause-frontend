import type { ReactElement } from "react";
import { Halftone } from "./Halftone";
import { TONIGHT_MARK, TONIGHT_NOTE } from "./horizon";

/**
 * 12 §18 / 32 §2 — the page backdrop, and the only part of it that is DOM.
 *
 * The other four layers have no markup at all and nothing to port, which is the point of the
 * block: none of them adds a hue, and none of them moves.
 *
 *   1. Film grain — `body,.nav,.dock{background:var(--grain) 0 0/240px 240px,var(--bg)}`, with
 *      the fixed sky in `body::before` over the top (`--grain2`, two colour fields, a deeper
 *      top). Light specks on dark, ink specks on paper.
 *   2. The light from above — `.sky`, `.cmp::before` and `.end`'s own radial `--lift`, plus the
 *      heading flares and the `#never` lamp beam, all pseudo-elements.
 *   3. The rails — `main::before` at ≥1300px: two hairlines with 48px ruler ticks just outside
 *      the 1160px column, masked in at the top and out at the bottom.
 *   4. The numbered section rules — `main{counter-reset:sec}` plus
 *      `.sec:not(.first)::before{content:counter(sec,decimal-leading-zero) "\2002\2002"
 *      attr(data-mark)}` and the dashed `::after` that ends in a cross where it meets a rail.
 *      They read the `data-mark` each `Section` already emits; nothing reads it in JS.
 *
 * So this component renders the fifth: the halftone horizon. A Server Component — it is a
 * preset, and only the leaf inside it needs the browser.
 *
 * `#tonight` is its one host, which is why there are no props: the spiked response-time
 * horizon under the hero is specified but has never existed in the markup, and the pixel
 * hero's `--band:0px` would give it no height (32 §2.3).
 */
export function Backdrop(): ReactElement {
  return (
    <Halftone
      mark={TONIGHT_MARK}
      note={
        <>
          <span>{TONIGHT_NOTE.lead}</span>
          <b>{TONIGHT_NOTE.value}</b>
        </>
      }
    />
  );
}
