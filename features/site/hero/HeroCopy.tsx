import type { ReactElement } from "react";
import { Wrap } from "@/features/site/kit";
import { UrlStartForm } from "@/features/site/start";
import { vars } from "@/lib/css-vars";
import { HERO_COPY, HERO_HEADLINE, HERO_RISE } from "./hero.data";

/**
 * 20 §5.3 — `div.wrap.hero-copy`, the only non-decorative content in the hero.
 *
 * A Server Component: four elements of static text plus one client leaf for the form. This is
 * the page strangers load, so everything that can be HTML is HTML.
 *
 * The four children carry `.rise` with an inline `--i`, and `.hero .rise` turns that index into
 * an 80 ms-apart entrance delay. `--i` is a unitless number and must stay one.
 */
export function HeroCopy(): ReactElement {
  return (
    <Wrap className="hero-copy">
      <h1 className="rise" style={vars({ "--i": HERO_RISE.headline })}>
        {HERO_HEADLINE.map((part, i) => {
          if (part.kind === "br") return <br key={i} />;
          if (part.kind === "em") return <em key={i}>{part.text}</em>;
          return part.text;
        })}
      </h1>
      <p className="lede rise" style={vars({ "--i": HERO_RISE.lede })}>
        {HERO_COPY.lede}
      </p>
      <UrlStartForm instance="top" className="rise" style={vars({ "--i": HERO_RISE.form })} />
      <p className="micro rise" style={vars({ "--i": HERO_RISE.micro })}>
        {HERO_COPY.micro}
      </p>
    </Wrap>
  );
}
