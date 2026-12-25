"use client";

import "client-only";
import { useSyncExternalStore } from "react";

/**
 * §8.1 — the whole state layer, with zero runtime dependencies.
 *
 * `useSyncExternalStore` already is the store: a subscribe function, a snapshot getter and a
 * second getter for the server. Everything below is the ~50 lines needed to produce that
 * triple. No context (a context provider re-renders its whole subtree), no reducer registry,
 * no selector memoisation layer.
 */
export interface Store<T> {
  subscribe(listener: () => void): () => void;
  getSnapshot(): T;
  getServerSnapshot(): T;
  /** The current value, outside React. Event handlers read this, never a hook. */
  get(): T;
  set(next: T): void;
  update(fn: (current: T) => T): void;
}

/**
 * `server` is the snapshot the server render and the hydrating client render both see. Pass a
 * stable reference: React calls the getter repeatedly and compares with `Object.is`.
 */
export function createStore<T>(initial: T, server: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();

  const set = (next: T): void => {
    if (Object.is(next, state)) return;
    state = next;
    // Copied first: a listener that unsubscribes itself must not shorten the live iteration.
    for (const listener of [...listeners]) listener();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    getServerSnapshot: () => server,
    get: () => state,
    set,
    update: (fn) => set(fn(state)),
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

/**
 * `select` runs on every snapshot read, so it must return a primitive or an already-stable
 * reference — returning a fresh object or array every call makes React re-render forever.
 */
export function useStoreSelector<T, S>(store: Store<T>, select: (snapshot: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.getSnapshot()),
    () => select(store.getServerSnapshot()),
  );
}
