import Link from "next/link";
import type { ReactElement } from "react";
import { Brand } from "@/components/brand";
import { Wrap } from "@/features/site/kit";
import { TOP_HREF } from "./nav.data";
import { FOOTER_BASE, FOOTER_COLUMNS, FOOTER_TAGLINE, type FooterLink } from "./footer.data";

/**
 * 23 §6 — `footer.foot`, a sibling of `<main>`.
 *
 * Each column is a real `<nav>` with its own `aria-label`, and the heading string is reused as
 * that label, exactly as authored. The links are bare anchors, not a list: `.foot-col a` is a
 * block, so the list semantics the source left out would also change the spoken output.
 *
 * Fully static — no state, no effects, no client JS.
 */
function FooterAnchor({ link }: { readonly link: FooterLink }): ReactElement {
  if (link.href.startsWith("/")) {
    return <Link href={link.href}>{link.label}</Link>;
  }
  // `data-go` is the valueless hook `features/site/start` wires; `#top` is the no-JS fallback.
  return link.go === true ? (
    <a href={link.href} data-go="">
      {link.label}
    </a>
  ) : (
    <a href={link.href}>{link.label}</a>
  );
}

export function SiteFooter(): ReactElement {
  return (
    <footer className="foot">
      <Wrap>
        <div className="foot-grid">
          <div className="foot-brand">
            <Brand href={TOP_HREF} />
            <p>{FOOTER_TAGLINE}</p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <nav className="foot-col" aria-label={column.label} key={column.label}>
              <p className="foot-h">{column.label}</p>
              {column.links.map((link) => (
                <FooterAnchor key={link.href} link={link} />
              ))}
            </nav>
          ))}
        </div>
        <div className="foot-base">
          {FOOTER_BASE.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      </Wrap>
    </footer>
  );
}
