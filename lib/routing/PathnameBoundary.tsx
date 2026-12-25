"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactElement, type ReactNode } from "react";

/**
 * The one sanctioned way to read `usePathname()` in this codebase.
 *
 * With `cacheComponents` on, the prerenderer builds a static shell that may be reused across
 * many URLs, so reading URL data during prerender is a build error (`CLIENT_HOOK_DYNAMIC`).
 * Calling `usePathname()` anywhere outside a Suspense boundary fails `next build`.
 *
 * Wrapping it here means the shell prerenders the fallback and the pathname-derived markup
 * streams in. The fallback must be the SAME chrome with the URL-derived state left out — an
 * empty box would make the console flash on every cold load.
 */

interface PathnameBoundaryProps {
  /** Rendered once the pathname is known. */
  readonly children: (pathname: string) => ReactNode;
  /** Prerendered into the static shell. Same markup, minus anything derived from the URL. */
  readonly fallback: ReactNode;
}

function PathnameReader({ render }: { readonly render: (pathname: string) => ReactNode }) {
  return render(usePathname());
}

export function PathnameBoundary({ children, fallback }: PathnameBoundaryProps): ReactElement {
  return (
    <Suspense fallback={fallback}>
      <PathnameReader render={children} />
    </Suspense>
  );
}
