import type { ReactElement } from "react";
import { Brand } from "@/components/brand";
import { NavBehaviour } from "./NavBehaviour";
import { NavEndCtas } from "./NavEndCtas";
import { NavLinks } from "./NavLinks";
import { TOP_HREF } from "./nav.data";

/**
 * 20 §3 / 13 §8.3 — `header.nav > div.nav-in > brand + links + end`.
 *
 * Bar-less by the time §20a has had its say: `.nav` drops its border and background, and the
 * glass is a `::before` whose opacity only rises under `.is-scrolled`. That class is the one
 * thing here that is not static, and `NavBehaviour` sets it imperatively so this stays a
 * Server Component.
 *
 * `NavBehaviour` renders nothing; it sits inside the header only so the nav and its behaviour
 * arrive and leave together.
 */
export function SiteNav(): ReactElement {
  return (
    <header className="nav">
      <div className="nav-in">
        <Brand href={TOP_HREF} />
        <NavLinks />
        <NavEndCtas />
      </div>
      <NavBehaviour />
    </header>
  );
}
