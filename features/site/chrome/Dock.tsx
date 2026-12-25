"use client";

import { useEffect, useState, type ReactElement } from "react";
import { LinkButton } from "@/components/kit";
import { cx } from "@/lib/cx";
import { NAV_COPY, TOP_HREF } from "./nav.data";

/**
 * The three sentinels, in source order (31 §2.2). Each is resolved with `querySelector`, so a
 * missing one is skipped silently — which is what happens on the `/login` variant of the page
 * before the sections mount.
 */
const SENTINELS: readonly string[] = ["#top .join", "#tonight", ".foot"];

/**
 * 23 §7 / 31 §2.2 — `div.dock#dock`, a sibling of `<main>` and `<footer>`.
 *
 * It shows only while **none** of the three sentinels intersects: the visitor is mid-page,
 * away from both start forms and the footer. The observer takes no options, so "in view" means
 * one pixel, root is the viewport.
 *
 * Client because the `.on` class is an `IntersectionObserver` result, and the observer has to
 * reach three nodes in other streams' subtrees — `getElementById`/`querySelector` is the
 * sanctioned way across a tree React does not own (32 §5.3). With no `IntersectionObserver`
 * the effect bails and the dock stays in its CSS default, hidden: the source's own
 * progressive-enhancement behaviour.
 *
 * The anchor is an `<a>`, never a `<button>`: `href="#top"` is the no-JS fallback.
 */
export function Dock(): ReactElement {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const inView = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      });
      setOn(inView.size === 0);
    });

    for (const selector of SENTINELS) {
      const el = document.querySelector(selector);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className={cx("dock", on && "on")} id="dock">
      <LinkButton label={NAV_COPY.start} href={TOP_HREF} kind="btn-f" data-go="" />
    </div>
  );
}
