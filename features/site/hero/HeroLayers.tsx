import type { ReactElement } from "react";
import { HeroPixelCanvas } from "./HeroPixelCanvas";

/**
 * 20 §5.2 — `div.hx#hx[aria-hidden]`, everything that sits behind the copy
 * (`position:absolute;inset:0;z-index:-1`, under the hero's own stacking context).
 *
 * Only the pixel canvas is here. The source's `.hx-fb`, `.hx-sky`, `.hx-land`, the six
 * `.hx-cl` clouds, the two `.hx-fig` captions and `.hx-chip` belong to the dawn / paper /
 * cloud designs, whose CSS is not ported (13 §0, styles/site/08-hero-pixel.css): under
 * `.hx>*{display:none}` with no `html[data-hero="dawn"]` rule left to un-hide them they would
 * be permanently invisible DOM. See deviations.
 *
 * Server: the `<div>` and the `<canvas>` are both plain markup. `id="hx"` and
 * `aria-hidden="true"` are both load-bearing — the backdrop is decoration and must stay out of
 * the accessibility tree.
 */
export function HeroLayers(): ReactElement {
  return (
    <div className="hx" id="hx" aria-hidden="true">
      <HeroPixelCanvas />
    </div>
  );
}
