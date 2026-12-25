// Client: the active tab is derived from `usePathname()`, which has no server equivalent.
"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { PathnameBoundary } from "@/lib/routing/PathnameBoundary";

export type TabItem = readonly [key: string, label: string];

export interface TabsProps {
  /** The route segment, e.g. `"settings"`. The first item's key is `""` — the default tab. */
  readonly base: string;
  readonly items: readonly TabItem[];
  readonly label?: string;
}

/**
 * 52 §1.12 — `tabs(base, items, cur)`. `aria-current="page"` is both the a11y state and the
 * styling hook (`.tabs a[aria-current]`), and it is matched on **presence**: an inactive tab
 * drops the attribute rather than writing `"false"` (§4.10).
 */
export function Tabs({ base, items, label = "Sections" }: TabsProps): ReactElement {
  const root = `/${base}`;
  const list = (current: string | null): ReactElement => (
    <nav className="tabs" aria-label={label}>
      {items.map(([key, text]) => (
        <Link
          key={key}
          href={key ? `${root}/${key}` : root}
          aria-current={key === current ? "page" : undefined}
        >
          {text}
        </Link>
      ))}
    </nav>
  );

  return (
    <PathnameBoundary fallback={list(null)}>
      {(pathname) =>
        list(
          pathname.startsWith(`${root}/`)
            ? (pathname.slice(root.length + 1).split("/")[0] ?? "")
            : "",
        )
      }
    </PathnameBoundary>
  );
}
