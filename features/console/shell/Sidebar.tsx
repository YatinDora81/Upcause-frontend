"use client";

import Link from "next/link";
import { Fragment, useEffect, useState, type ReactElement } from "react";
import { Brand } from "@/components/brand";
import { Chip, Icon, type ConsoleIconName } from "@/components/kit";
import { Avatar, Dot, Meter } from "@/features/console/kit";
import { IDS } from "@/lib/a11y/ids";
import { HOME_URL } from "@/lib/config";
import { PLANS } from "@/lib/constants/domain";
import { LABEL, NAV } from "@/lib/constants/nav";
import { pageHref, ROUTES } from "@/lib/constants/routes";
import { num } from "@/lib/format/number";
import { cx } from "@/lib/cx";
import { cap } from "@/lib/format/text";
import { useHotkey } from "@/lib/hooks/useHotkey";
import { PathnameBoundary } from "@/lib/routing/PathnameBoundary";
import { createStore, useStore } from "@/lib/store/createStore";
import { useApi, useConsole } from "@/lib/store/useConsole";

/**
 * 52 §2 — `.side.open` is the whole mobile drawer, toggled by the menu button and cleared by the
 * scrim, by Escape and by every navigation (the source's `render()` rebuilt `#side` without the
 * class). It is not a member of `ui`: 51 §3 freezes that object's key set, so the flag lives
 * beside the element that owns the class name, and `Scrim` / `TopBar` import these three.
 */
const drawer = createStore(false, false);

export const toggleSidebar = (): void => drawer.update((open) => !open);
export const closeSidebar = (): void => drawer.set(false);

/** `NAV`'s icon column is typed `string`; every value in it is a console sprite id, and
 *  `ConsoleSprite`'s exhaustive `Record<ConsoleIconName, …>` is what would break if one were not. */
const navIcon = (name: string): ConsoleIconName => name as ConsoleIconName;

interface SidebarData {
  readonly team: string;
  readonly plan: string;
  readonly user: string;
  readonly role: string;
  /** `db.incidents.filter(i => !i.resolved).length` — acknowledged still counts as open. */
  readonly open: number;
  readonly used: number;
  readonly cap: number;
}

export function Sidebar(): ReactElement {
  return (
    // Only `aria-current` on the nav links is URL-derived, so the prerendered shell is the whole
    // sidebar with no link marked active and the active state streams in (see PathnameBoundary).
    <PathnameBoundary fallback={<SidebarChrome pathname={null} />}>
      {(pathname) => <SidebarChrome pathname={pathname} />}
    </PathnameBoundary>
  );
}

function SidebarChrome({ pathname }: { readonly pathname: string | null }): ReactElement {
  const open = useStore(drawer);
  const api = useApi();
  const snapshot = useConsole();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<SidebarData | null>(null);

  useEffect(() => {
    closeSidebar();
  }, [pathname]);

  useHotkey("Escape", closeSidebar);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [session, incidents, monitors] = await Promise.all([
        api.session.me(),
        api.incidents.list(),
        api.monitors.list(),
      ]);
      if (!live || !session.ok || !incidents.ok || !monitors.ok) return;
      const plan = PLANS[session.data.team.plan];
      setData({
        team: session.data.team.name,
        plan: plan.name,
        user: session.data.user.name,
        role: cap(session.data.user.role),
        open: incidents.data.items.filter((incident) => !incident.resolved).length,
        used: monitors.data.items.filter((m) => !m.byplan).length,
        cap: plan.monitors,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  const signOut = (): void => {
    void (async () => {
      await api?.session.signOut();
      // 52 §4.5 `ACT.signout` — a hard navigation, because the marketing page is a second
      // root layout with a second stylesheet (§1 principle 2).
      window.location.href = HOME_URL;
    })();
  };

  const page = pathname?.split("/")[1] ?? "";
  const count = data?.open ?? 0;

  return (
    <aside className={cx("side", open && "open")} id={IDS.sidebar}>
      <div className="side-h">
        <Brand href={HOME_URL} />
      </div>

      <Link className="teamc" href={ROUTES.settings}>
        <b>{data?.team ?? ""}</b>
        {data === null ? null : <Chip label={data.plan} />}
      </Link>

      <nav aria-label="Main">
        {NAV.map(([heading, entries]) => (
          <Fragment key={heading}>
            <p className="nav-h">{heading}</p>
            {entries.map(([key, icon]) => (
              <Link
                key={key}
                className="nl"
                href={pageHref(key)}
                aria-current={page === key ? "page" : undefined}
              >
                <Icon name={navIcon(icon)} />
                {LABEL[key]}
                {key === "incidents" && count > 0 ? (
                  <span className="cnt" aria-label={`${count} open`}>
                    {count}
                  </span>
                ) : null}
              </Link>
            ))}
          </Fragment>
        ))}
      </nav>

      <div className="side-foot">
        {data === null ? null : (
          <Link className="usec" href={ROUTES.settingsBilling}>
            <span>
              {data.used} of {num(data.cap)} monitors
            </span>
            <Meter value={`${Math.min(100, (data.used / data.cap) * 100).toFixed(1)}%`} />
          </Link>
        )}
        <span className="livep">
          {/* 52 §2 — the source's `<span class="dot ok">` carries no name: the sentence beside
              it already says what it means, so the empty label keeps it out of the a11y tree. */}
          <Dot tone="ok" label="" />
          Checking from 3 regions
        </span>
        <div className="mec">
          <Avatar name={data?.user ?? ""} />
          <div>
            <b>{data?.user ?? ""}</b>
            <span>{data?.role ?? ""}</span>
          </div>
          <button
            className="iconb"
            type="button"
            aria-label="Sign out and go back to the homepage"
            onClick={signOut}
          >
            <Icon name="out" />
          </button>
        </div>
      </div>
    </aside>
  );
}
