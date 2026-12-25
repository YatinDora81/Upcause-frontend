"use client";

import "client-only";
import { RANK, type Role } from "@/lib/constants/roles";
import { toast } from "./toastStore";

/**
 * 51 §6 — `can(r)`, with the actor passed in rather than read from `me()`, which is what makes
 * it pure and safe to call during render. `RANK` is numeric: owner ≥ admin ≥ member ≥ viewer.
 * An unknown actor (the session has not loaded) can do nothing. See deviations.md §23.
 */
export const can = (actor: Role | undefined, required: Role): boolean =>
  (actor === undefined ? 0 : RANK[actor]) >= RANK[required];

let rendering = false;

/**
 * Called by the console hooks. React never yields across a microtask inside one render pass,
 * so the flag is set for exactly the synchronous render it was raised in.
 */
export function markRenderPhase(): void {
  if (rendering || process.env.NODE_ENV === "production") return;
  rendering = true;
  queueMicrotask(() => {
    rendering = false;
  });
}

/**
 * 51 §6 — `need(r)`. **Impure**: a denial raises a toast, which writes to a store the tree is
 * subscribed to. Event handlers only. `can()` is the question to ask during render, and in
 * development asking this one there throws instead of corrupting the render pass.
 *
 * Copy verbatim: `"This needs the " + r + " role."`, tone `bad`.
 */
export function need(actor: Role | undefined, required: Role): boolean {
  if (rendering) {
    throw new Error(
      "need() has side effects and was called during render. Use can() for render-time checks.",
    );
  }
  if (can(actor, required)) return true;
  toast(`This needs the ${required} role.`, "bad");
  return false;
}
