"use client";

import { useEffect, type ReactElement, type ReactNode } from "react";
import { useHotkey } from "@/lib/hooks/useHotkey";
import { consoleStore } from "@/lib/store/consoleStore";
import { openPalette } from "../shell/CommandPalette";

export interface ConsoleProviderProps {
  readonly children: ReactNode;
}

/**
 * 51 §8, 52 §8 — the console's boot sequence, mounted by `(app)/(console)/layout.tsx` and
 * nowhere higher, so `/plans`, `/status/[slug]` and `/ack/[id]` never ship the store (§7.1.2).
 *
 * There is no context: `lib/store/**` is a `useSyncExternalStore` singleton, so this component
 * only has to start things. `seedOnce()` is idempotent, which is what makes React 19
 * StrictMode's double-invoked mount effect safe.
 *
 * The engine's own one-second escalation tick starts behind the seam on the first `subscribe()`
 * and stops with the last listener; `SimulationClock` is the view-side counter.
 */
export function ConsoleProvider({ children }: ConsoleProviderProps): ReactElement {
  useEffect(() => {
    consoleStore.seedOnce();
  }, []);

  // 52 §8 — Ctrl+K / ⌘K anywhere, `preventDefault`, and nothing else runs on that keystroke.
  useHotkey("k", openPalette, { mod: true, preventDefault: true });

  return <>{children}</>;
}
