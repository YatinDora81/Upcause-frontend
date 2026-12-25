"use client";

import { createContext, useContext } from "react";

export type Announce = (message: string) => void;

/** No provider → announcements are dropped rather than crashing a subtree. */
const silent: Announce = () => {};

/**
 * Provided by the single `<LiveRegion>` per surface — `(site)`'s `<p class="sr" id="live"
 * role="status">` and `(app)`'s `#toasts`. There is exactly one live node per document, so the
 * sections that announce (the escalation sim, the status-page draft, the plan chat) share it.
 */
export const AnnounceContext = createContext<Announce>(silent);

export const useAnnounce = (): Announce => useContext(AnnounceContext);
