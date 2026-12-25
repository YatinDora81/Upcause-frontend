/** 51 §4.12 — written in the same transaction as the change. */

import type { AuditVia, Ms } from "./scalars";

export interface AuditEntry {
  at: Ms;
  /** `TeamMember["id"]` or `ApiKey["id"]` — resolved by `actorName()`. */
  actor: string;
  via: AuditVia;
  /** Dotted verb: `monitor.create`, `policy.put`, `api_key.delete`, … */
  action: string;
  /** Free-form object reference: an id, a name, or an email. */
  object: string;
  ip: string;
}
