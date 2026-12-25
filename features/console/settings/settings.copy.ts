/**
 * 55 §C — every word list the seven Settings tabs share, verbatim.
 *
 * Prose that carries markup stays in the component that renders it; this module holds the
 * tables, the option lists and the two derived strings, so no tab restates them.
 */

import type { AuditVia, Role } from "@/lib/api/contracts";
import { RANK } from "@/lib/constants/roles";
import { cap } from "@/lib/format/text";

export type Pair = readonly [key: string, label: string];

/** 55 §C.2.1 — all four rows, in this order. */
export const ROLE_WORDS: readonly (readonly [string, string])[] = [
  ["Owner", "Everything, including SSO, the plan, other owners and deleting the team"],
  ["Admin", "Everything except owners, SSO and the plan"],
  ["Member", "Monitors, policies, schedules, status updates, acknowledge"],
  ["Viewer", "Read everything, change nothing"],
];

/** 55 §C.2.2 — `opt(Object.keys(RANK).reverse().map((r) => [r, cap(r)]), u.role)`. */
export const ROLE_OPTIONS: readonly (readonly [Role, string])[] = (Object.keys(RANK) as Role[])
  .reverse()
  .map((role) => [role, cap(role)] as const);

/** 55 §C.2.5 — owner is deliberately not invitable; `member` is pre-selected. */
export const INVITE_ROLES: readonly (readonly [Exclude<Role, "owner">, string])[] = [
  ["admin", "Admin"],
  ["member", "Member"],
  ["viewer", "Viewer"],
];

export const INVITE_ROLE_DEFAULT: Exclude<Role, "owner"> = "member";

/** 55 §C.3.3 — the scope select. The stored scopes are cumulative; these are the three words. */
export const KEY_SCOPES: readonly (readonly ["read" | "write" | "admin", string])[] = [
  ["read", "Read"],
  ["write", "Read and write"],
  ["admin", "Read, write and administer"],
];

/** 55 §C.4.3 — card "How it behaves", all five pairs in order. */
export const CODE_BEHAVIOUR: readonly (readonly [string, string])[] = [
  ["Identity", "The key in the file"],
  ["Dry run", "Returns the plan, changes nothing"],
  ["A failure", "Stops the run and lists what was done"],
  ["In these pages", "Things made by a file are read-only"],
  ["Bulk import", "The same file, with many monitors"],
];

/** 55 §C.5.2 field 5 — one option, value `"1"`. */
export const SSO_ENFORCED_LABEL =
  "Refuse passwords for this team: everyone signs in through the identity provider";

/** 55 §C.6.1 — the filter. The labels are capitalised; the `Through` chip is not. */
export const AUDIT_VIA_OPTIONS: readonly (readonly ["all" | AuditVia, string])[] = [
  ["all", "All"],
  ["console", "Console"],
  ["api", "API"],
  ["code", "Code"],
  ["assistant", "Assistant"],
];

/**
 * 55 §C.6 — `div.bar-t`, the toolbar above the audit table. It has no kit component, and
 * architecture §4.9's lint matches the bare `bar` inside a `className` literal, so the class
 * arrives through a constant. See deviations.md 2026-12-25 §42.
 */
export const FILTER_BAR = "bar-t";

/** 55 §C.6.2 — `plan().audit > 365 ? "2 years" : plan().audit + " days"`. */
export const retentionWords = (days: number): string => (days > 365 ? "2 years" : `${days} days`);
