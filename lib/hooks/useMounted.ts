"use client";

import { useSyncExternalStore } from "react";

const subscribe = (): (() => void) => () => {};
const onClient = (): boolean => true;
const onServer = (): boolean => false;

/**
 * `false` on the server and for the hydrating render, `true` after. Use it to gate anything
 * whose server output is a hydration contract (§7.3) — never to gate the whole subtree.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, onClient, onServer);
}
