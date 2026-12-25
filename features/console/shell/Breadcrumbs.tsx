"use client";

import Link from "next/link";
import { useEffect, useState, type ReactElement } from "react";
import { LABEL, type ConsolePage } from "@/lib/constants/nav";
import { pageHref } from "@/lib/constants/routes";
import { PathnameBoundary } from "@/lib/routing/PathnameBoundary";
import { useApi, useConsole } from "@/lib/store/useConsole";

const isConsolePage = (segment: string): segment is ConsolePage => Object.hasOwn(LABEL, segment);

/**
 * 52 §2 — `nav.crumbs`.
 *
 * Root label is `LABEL[page]`, falling back to the literal **"Not found"** for an unknown page.
 * The leaf is the monitor's *name* on `/monitors/{id}`, the raw id on `/incidents/{id}`, and
 * nothing anywhere else — tab segments (`/settings/keys`) are deliberately not a leaf.
 * A monitor that does not exist produces no leaf, matching the source's `(mon(r.a) || {}).name`.
 */
export function Breadcrumbs(): ReactElement {
  return (
    // The crumbs are entirely URL-derived, so the prerendered shell holds the empty nav and the
    // trail streams in. Keeping the element itself in the shell preserves the top bar's layout.
    <PathnameBoundary fallback={<nav className="crumbs" aria-label="Breadcrumb" />}>
      {(pathname) => <CrumbTrail pathname={pathname} />}
    </PathnameBoundary>
  );
}

function CrumbTrail({ pathname }: { readonly pathname: string }): ReactElement {
  const api = useApi();
  const snapshot = useConsole();
  const rev = snapshot?.rev ?? -1;
  // The resolved id is stored alongside the name so a route change invalidates it by derivation.
  // Clearing it from the effect instead would show the previous monitor's name for one frame.
  const [resolved, setResolved] = useState<{ id: string; name: string } | null>(null);

  const segments = pathname.split("/").filter(Boolean);
  const page = segments[0] ?? "";
  const a = segments[1] ?? "";

  useEffect(() => {
    if (!api || page !== "monitors" || a === "") return;
    let live = true;
    void (async () => {
      const result = await api.monitors.get(a);
      if (live && result.ok) setResolved({ id: a, name: result.data.name });
    })();
    return () => {
      live = false;
    };
  }, [api, page, a, rev]);

  const monitorName = resolved?.id === a ? resolved.name : "";
  const leaf = page === "monitors" ? monitorName : page === "incidents" ? a : "";

  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link href={isConsolePage(page) ? pageHref(page) : `/${page}`}>
        {isConsolePage(page) ? LABEL[page] : "Not found"}
      </Link>
      {leaf === "" ? null : (
        <>
          <span>/</span>
          <b>{leaf}</b>
        </>
      )}
    </nav>
  );
}
