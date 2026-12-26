/** 51 §4.11, §4.12, 55 §C — people, how to reach them, the team, its keys and its SSO. */

import type { ApiScope, ContactKind, Ms, PlanId, Role } from "./scalars";

/** `db.users`; "team member" in the UI. */
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface ContactMethod {
  id: string;
  /** `TeamMember["id"]`. */
  user: string;
  kind: ContactKind;
  /** E.164 number for `phone`, an opaque device token for `push`. */
  address: string;
  label: string;
  /** An unverified contact is NEVER used for paging. */
  verified: boolean;
}

export interface ContactInput {
  kind: ContactKind;
  address: string;
  label: string;
}

/**
 * What `sendCode()` answers with. A real backend texts the code and returns `demoCode: ""`;
 * the mock cannot send anything, so it hands the six digits back for the
 * `Demo: the text would read “Your uptime code is …”.` toast (54 §10.4).
 * See `deviations.md` 2026-12-25 §18.
 */
export interface VerificationCodeSent {
  readonly demoCode: string;
}

export interface Team {
  id: string;
  name: string;
  plan: PlanId;
  /** Assistant feature flag; owner-only switch. */
  assistant: boolean;
  /** Paid messages already sent this month, against `PLANS[plan].paid`. */
  paid_sent: number;
  /** Assistant tokens used this month, against the hard-coded 1,000,000. */
  tokens: number;
}

/** Owner is deliberately not invitable (55 §C.2.5). */
export interface InviteInput {
  email: string;
  role: Exclude<Role, "owner">;
}

export interface ApiKey {
  id: string;
  name: string;
  /** Cumulative: `admin` ⇒ `["read", "write", "admin"]`. */
  scopes: ApiScope[];
  created: Ms;
  /** Last used; 0 means never. */
  used: Ms;
}

export interface ApiKeyInput {
  name: string;
  scope: ApiScope;
}

/** The one-time secret is returned once and never again. */
export interface ApiKeyCreated {
  key: ApiKey;
  secret: string;
}

export interface SsoConnection {
  issuer: string;
  client_id: string;
  domains: string[];
  /** Refuse passwords for this team: everyone signs in through the identity provider. */
  enforced: boolean;
}

/** A domain claimed for SSO. It counts only after its DNS TXT record is found (§18). */
export interface SsoDomain {
  readonly domain: string;
  readonly token: string;
  readonly ok: boolean;
}

/** `client_secret` is accepted and never stored, never echoed back (55 §C.5.3). */
export interface SsoInput {
  issuer: string;
  client_id: string;
  client_secret: string;
  domains: string[];
  enforced: boolean;
}

/** `me()` plus the team it belongs to — one read, so the shell never renders half a session. */
export interface Session {
  user: TeamMember;
  team: Team;
}
