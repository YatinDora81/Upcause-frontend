import type { ReactElement } from "react";
import { Chip, Icon, type SiteIconName } from "@/components/kit";
import { CLS, type BrandKey } from "./channels.data";

/**
 * Where a brand's own mark is served from. **Empty string means "keep the plain glyph"**, which
 * is the shipped state of all five: the source fetched these from `api.iconify.design`, and its
 * own top comment (32 §1.5) forbids that at launch — a third-party request on the critical path
 * of this section, for files whose trademark terms are an open legal question (32 §1.6).
 *
 * To ship a real mark: commit the official file as `public/brand/<key>.svg` and fill its line in
 * here. Nothing else changes — the glyph and the logo are the same two branches below, and
 * `.ic.logo` already carries the 22 / 14 / 24 px sizes.
 */
const BRAND_SRC: Readonly<Record<BrandKey, string>> = {
  slack: "",
  discord: "",
  whatsapp: "",
  telegram: "",
  gmail: "",
};

export interface BrandLogoProps {
  /** The sprite symbol that is both the fallback and, today, the shipped mark. */
  readonly glyph: SiteIconName;
  readonly brand?: BrandKey;
}

/**
 * 32 §1 — one channel glyph, swapped for the brand's own file when there is one.
 *
 * A server component: with every `BRAND_SRC` line empty this is a plain `<svg><use/></svg>` and
 * ships no JavaScript. The source's `onload` gate existed only because the remote file could
 * fail; a self-hosted file under `public/` is same-origin and cannot be blocked, so rendering it
 * directly is both simpler and free of the detached-clone race the source had (30 §2.5).
 */
export function BrandLogo({ glyph, brand }: BrandLogoProps): ReactElement {
  const src = brand === undefined ? "" : BRAND_SRC[brand];
  if (src === "") return <Icon name={glyph} />;

  // 32 §1.6.5 — a plain <img> over next/image: the files are tiny, SVG optimisation is off
  // anyway, and the width/height pair is already pinned by `.ic.logo` in CSS.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={CLS.logo} alt="" src={src} />;
}

export interface BrandChipProps {
  readonly label: string;
  readonly glyph: SiteIconName;
  readonly brand?: BrandKey;
}

/**
 * A `.nd-ch` chip: one channel's mark and its name. Shared by the delivery timeline and the
 * escalation nodes, which is why the chip sizes (`.chip .ic`, `.chip .ic.logo`) are their own
 * CSS pair.
 */
export function BrandChip({ label, glyph, brand }: BrandChipProps): ReactElement {
  return (
    <Chip
      label={
        <>
          <BrandLogo glyph={glyph} brand={brand} />
          {label}
        </>
      }
    />
  );
}
