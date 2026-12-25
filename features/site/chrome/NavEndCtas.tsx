import Link from "next/link";
import type { ReactElement } from "react";
import { LinkButton } from "@/components/kit";
import { ThemeToggle } from "@/components/theme";
import { ROUTES } from "@/lib/constants/routes";
import { NAV_COPY, NAV_LINKS, TOP_HREF } from "./nav.data";
import { NavMenu } from "./NavMenu";

/**
 * 20 §3.4–3.6 — `div.nav-end`: the theme button, the log-in link, the filled CTA and the
 * mobile disclosure, in that DOM order.
 *
 * `#theme` is the one id the ported CSS and the pre-paint script agree on, so it stays.
 * `labelMode="rewriting"` is the marketing surface's contract: the server emits
 * "Switch to the light theme" and the button corrects itself once the script's choice is
 * readable (§4.5).
 *
 * The panel's six links and its footer are built here, on the server, and passed to `NavMenu`
 * as children — the client chunk is then just the three close handlers.
 */
export function NavEndCtas(): ReactElement {
  return (
    <div className="nav-end">
      <ThemeToggle labelMode="rewriting" id="theme" />
      <Link className="nav-login" href={ROUTES.login}>
        {NAV_COPY.login}
      </Link>
      <LinkButton
        label={NAV_COPY.start}
        href={TOP_HREF}
        kind="btn-f"
        small
        className="nav-cta"
        data-go=""
      />
      <NavMenu>
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
        <div className="menu-foot">
          <LinkButton label={NAV_COPY.login} href={ROUTES.login} kind="btn-t" />
          <LinkButton label={NAV_COPY.start} href={TOP_HREF} kind="btn-f" data-go="" />
        </div>
      </NavMenu>
    </div>
  );
}
