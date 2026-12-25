/** 51 §4.10, 54 §12 — the status page, its components, custom domains and updates. */

import type { DomainState, Ms, UpdateState } from "./scalars";

/** A component is either one monitor or a whole group; `name` is snapshotted at save time. */
export interface StatusComponent {
  name: string;
  /** `Monitor["id"]`, when the component is a single monitor. */
  monitor?: string;
  /** `Group["id"]`, when the component is a group. */
  group?: string;
}

export interface StatusDomain {
  id: string;
  host: string;
  state: DomainState;
  /** The full TXT record value, e.g. `uptime-verify=9f2c41d07ab35e68`. */
  token: string;
}

export interface Update {
  id: string;
  state: UpdateState;
  title: string;
  body: string;
  at: Ms;
  /** `Incident["id"]` this update is about, or "". */
  inc?: string;
}

export interface StatusPage {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  subscribers: number;
  components: StatusComponent[];
  domains: StatusDomain[];
  /** Newest first. */
  updates: Update[];
}

/** `PUT /v1/status-pages`; absent `id` creates. */
export interface StatusPageInput {
  id?: string;
  title: string;
  slug: string;
  published: boolean;
  components: StatusComponent[];
}

export interface UpdateInput {
  state: UpdateState;
  title: string;
  body: string;
  /** `Incident["id"]`, or "" for none. */
  inc: string;
}

export interface DomainInput {
  host: string;
}
