"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactElement } from "react";
import { Icon, type ConsoleIconName } from "@/components/kit";
import { IDS } from "@/lib/a11y/ids";
import { TYPES } from "@/lib/constants/domain";
import { LABEL, NAV } from "@/lib/constants/nav";
import { ROUTES, incidentHref, monitorHref, pageHref } from "@/lib/constants/routes";
import { cx } from "@/lib/cx";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { toggleTheme } from "@/lib/theme/theme";

/** 52 §5 — results are capped at nine, before any ranking (there is none: source order wins). */
const CAP = 9;

/** 52 §5 source 4 — the first eight incidents only. */
const INCIDENT_CAP = 8;

interface PalItem {
  readonly key: string;
  readonly label: string;
  /** The `<small>` on the right: "Page", "Action", "HTTP monitor", "Incident". */
  readonly sub: string;
  readonly icon: ConsoleIconName;
  readonly href?: string;
  readonly run?: () => void;
}

const EMPTY: readonly PalItem[] = [];

/** `NAV`'s icon column is typed `string`; every value in it is a console sprite id. */
const navIcon = (name: string): ConsoleIconName => name as ConsoleIconName;

/** 52 §5 source 1 — every `NAV` entry flattened across its groups, in `NAV` order. */
const PAGES: readonly PalItem[] = NAV.flatMap(([, entries]) =>
  entries.map(([key, icon]) => ({
    key: `page:${key}`,
    label: LABEL[key],
    sub: "Page",
    icon: navIcon(icon),
    href: pageHref(key),
  })),
);

/**
 * 52 §5 — the palette. Four sources in a fixed order, a plain substring filter over
 * `"{label} {subtitle}"`, nine results, and `.pal-i.on` as the roving highlight.
 *
 * No `role="listbox"`/`option` and no `aria-activedescendant`: the source has neither, and the
 * CSS keys off the `on` class. The input keeps `aria-label="Search"`.
 */
export function CommandPalette(): ReactElement {
  const router = useRouter();
  const api = useApi();
  const snapshot = useConsole();
  const rev = snapshot?.rev ?? -1;

  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [monitors, setMonitors] = useState<readonly PalItem[]>(EMPTY);
  const [incidents, setIncidents] = useState<readonly PalItem[]>(EMPTY);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [ms, is] = await Promise.all([api.monitors.list(), api.incidents.list()]);
      if (!live) return;
      if (ms.ok) {
        setMonitors(
          ms.data.items.map((m) => ({
            key: `monitor:${m.id}`,
            label: m.name,
            sub: `${TYPES[m.type][1]} monitor`,
            icon: "pulse",
            href: monitorHref(m.id),
          })),
        );
      }
      if (is.ok) {
        setIncidents(
          is.data.items.slice(0, INCIDENT_CAP).map((i) => ({
            key: `incident:${i.id}`,
            label: `${i.id}, ${i.name}`,
            sub: "Incident",
            icon: "bell",
            href: incidentHref(i.id),
          })),
        );
      }
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  /**
   * 52 §5 source 2 — exactly two, hard-coded. `ACT["new-monitor"]` opens `monitorForm(null)`,
   * which ships with stream F's `MonitorForm` (§10.2); until then the entry routes to the page
   * that will host it. Its position, label, subtitle and icon are already final.
   * See deviations.md 2026-12-25 §37.
   */
  const actions = useMemo<readonly PalItem[]>(
    () => [
      {
        key: "action:new-monitor",
        label: "New monitor",
        sub: "Action",
        icon: "plus",
        run: () => router.push(ROUTES.monitors),
      },
      { key: "action:theme", label: "Switch theme", sub: "Action", icon: "sun", run: toggleTheme },
    ],
    [router],
  );

  const items = useMemo<readonly PalItem[]>(() => {
    const needle = query.trim().toLowerCase();
    return [...PAGES, ...actions, ...monitors, ...incidents]
      .filter((item) => `${item.label} ${item.sub}`.toLowerCase().includes(needle))
      .slice(0, CAP);
  }, [query, actions, monitors, incidents]);

  const index = items.length === 0 ? -1 : Math.min(active, items.length - 1);

  const activate = (item: PalItem): void => {
    // 52 §5 — `data-pal` closes the dialog BEFORE the action runs, so "Switch theme" and
    // "New monitor" both happen with the palette already dismissed.
    closeDlg();
    if (item.run) item.run();
    else if (item.href !== undefined) router.push(item.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
    event.preventDefault();
    if (items.length === 0) return;
    if (event.key === "Enter") {
      const chosen = items[Math.max(index, 0)];
      if (chosen) activate(chosen);
      return;
    }
    const step = event.key === "ArrowDown" ? 1 : -1;
    setActive((index + step + items.length) % items.length);
  };

  return (
    <>
      <input
        className="in"
        id={IDS.paletteQuery}
        placeholder="A page, a monitor or an incident"
        autoComplete="off"
        aria-label="Search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          // Re-rendering the list resets the highlight to the first row (52 §5).
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      <ul className="pal" id={IDS.paletteList}>
        {items.length === 0 ? (
          <li className="hint">Nothing matches. Try a monitor&apos;s name.</li>
        ) : (
          items.map((item, i) => (
            <li key={item.key}>
              <button
                type="button"
                className={cx("pal-i", i === index && "on")}
                onClick={() => activate(item)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
                <small>{item.sub}</small>
              </button>
            </li>
          ))
        )}
      </ul>
      <p className="hint">Arrow keys to move, Enter to open, Esc to close.</p>
    </>
  );
}

let opened = 0;

/**
 * 52 §5 / §8 — Ctrl+K and ⌘K open the palette **and reset it** even when it is already open.
 * The fresh `key` is what makes React remount rather than reconcile the previous query into
 * the new dialog body.
 */
export function openPalette(): void {
  opened += 1;
  openDlg("Jump to", <CommandPalette key={opened} />);
}
