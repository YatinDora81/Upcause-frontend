import type { ReactElement } from "react";
import { themeBootScript, type HeroFlag } from "@/lib/theme/theme-boot";

export interface ThemeScriptProps {
  /** `(site)` passes `"pixel"`; `(app)` passes nothing (§4.5). */
  readonly hero?: HeroFlag;
}

/**
 * §4.5 — the pre-paint theme bootstrap, inlined verbatim from `lib/theme/theme-boot.ts`.
 *
 * A Server Component, and raw `<script dangerouslySetInnerHTML>` rather than `next/script`,
 * because it has to be **the first child of `<head>`** and execute before the stylesheet:
 * anything deferred (including a `useEffect`) paints the wrong theme first. Both root layouts
 * therefore render `<head><ThemeScript …/>…</head>` and carry `suppressHydrationWarning` on
 * `<html>`, since this script mutates attributes and classes React owns.
 */
export function ThemeScript({ hero }: ThemeScriptProps): ReactElement {
  return <script dangerouslySetInnerHTML={{ __html: themeBootScript(hero) }} />;
}
