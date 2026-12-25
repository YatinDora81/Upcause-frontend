import type { ReactElement } from "react";
import { StartLink } from "@/features/site/start";
import { HeroCopy } from "./HeroCopy";
import { HeroLayers } from "./HeroLayers";
import { HeroStory } from "./HeroStory";

/**
 * 20 §5 / 13 §4 — `section.hero#top`, the first thing on the page.
 *
 * `#top` is the target of the brand link and of all four `[data-go]` CTAs, and it is also the
 * element the story writes `g1…g5` / `ok` onto, so the id stays.
 *
 * Server. Three children are static markup; the two client leaves are as small as they can be
 * — the canvas inside `.hx`, and the status line inside `.hv-pixel` — plus the form inside the
 * copy. Nothing above them is a client component.
 *
 * Only the pixel design ships (`<html data-hero="pixel">`, A 26 and A 45), so the `.hv-paper`,
 * `.hv-cloud` and `.hv-poster` blocks that follow in the source are not ported. `.hv-pixel`
 * keeps `aria-hidden="true"`: it is narration for sighted visitors, and every word of it is
 * already in the headline and the lede.
 *
 * `StartLink` renders nothing; it is here so the `[data-go]` wiring arrives with the field it
 * scrolls to. The page must not mount a second one.
 */
export function Hero(): ReactElement {
  return (
    <section className="hero" id="top">
      <HeroLayers />
      <HeroCopy />
      <div className="wrap hv hv-pixel" aria-hidden="true">
        <HeroStory />
      </div>
      <StartLink />
    </section>
  );
}
