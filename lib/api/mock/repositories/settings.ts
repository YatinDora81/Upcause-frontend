/**
 * 55 §C — team, API keys, SSO, the audit log, the plan, and groups.
 *
 * `GroupRepository` lives here because "Groups and tags" is a Settings tab (§C.8) and §2's
 * repository list has no `groups.ts`.
 */

import { RANK } from "@/lib/constants/roles";
import type {
  ApiKeyRepository,
  AuditRepository,
  GroupRepository,
  PlanRepository,
  SsoRepository,
  TeamRepository,
} from "../../contracts/api";
import type { AuditEntry } from "../../contracts/audit";
import type { Group, GroupInput } from "../../contracts/monitor";
import type { PlanSnapshot } from "../../contracts/plan";
import type { Page, Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import type {
  ApiKey,
  ApiKeyCreated,
  ApiKeyInput,
  InviteInput,
  SsoConnection,
  SsoDomain,
  SsoInput,
  Team,
  TeamMember,
} from "../../contracts/team";
import { can, meOf, planOf, pushAudit, userOf, type MockContext } from "../db";
import { applyPlan } from "./billing";
import { nid } from "../engine/ids";
import { hash } from "../engine/rng";

const EMAIL = /^\S+@\S+\.\S+$/;

const page = <T>(items: readonly T[], cursor: string | undefined, limit: number): Page<T> => {
  const from = Number(cursor ?? "0") || 0;
  const slice = items.slice(from, from + limit);
  return {
    items: slice,
    cursor: from + limit < items.length ? String(from + limit) : null,
    total: items.length,
  };
};

export function createTeamRepository(ctx: MockContext): TeamRepository {
  const { db } = ctx;

  return {
    async members(): Promise<Result<readonly TeamMember[]>> {
      return ok(db.users);
    },

    /** No member row is created — an invitation is sent and audited. */
    async invite(i: InviteInput): Promise<Result<void>> {
      const email = i.email.trim();
      if (!EMAIL.test(email)) {
        return err("validation", 400, "", { email: "That is not an email address." });
      }
      pushAudit(db, ctx.clock.now(), ctx.via, "member.invite", email);
      ctx.touch();
      return ok(undefined);
    },

    async setRole(id, role): Promise<Result<readonly TeamMember[]>> {
      const u = userOf(db, id);
      if (!u) return err("not_found", 404, "No member with that id.");
      if ((role === "owner" || u.role === "owner") && meOf(db)?.role !== "owner") {
        return err("forbidden", 403, "Only an owner can make or change an owner.");
      }
      u.role = role;
      pushAudit(db, ctx.clock.now(), ctx.via, "member.role", u.email);
      ctx.touch();
      return ok(db.users);
    },

    async removeMember(id): Promise<Result<void>> {
      const u = userOf(db, id);
      if (!u) return err("not_found", 404, "No member with that id.");
      if (RANK[u.role] === RANK.owner && meOf(db)?.role !== "owner") {
        return err("forbidden", 403, "Only an owner can remove an owner.");
      }
      db.users = db.users.filter((x) => x !== u);
      pushAudit(db, ctx.clock.now(), ctx.via, "member.remove", u.email);
      ctx.touch();
      return ok(undefined);
    },

    /** Owner-only, even though the rest of the Team tab is admin-gated. */
    async setAssistant(enabled): Promise<Result<Team>> {
      if (meOf(db)?.role !== "owner") {
        return err("forbidden", 403, "This needs the owner role.");
      }
      db.team.assistant = enabled;
      pushAudit(db, ctx.clock.now(), ctx.via, "team.update", "assistant");
      ctx.touch();
      return ok(db.team);
    },

    async signOutEverywhere(): Promise<Result<void>> {
      pushAudit(db, ctx.clock.now(), ctx.via, "session.revoke_all", db.me);
      ctx.touch();
      return ok(undefined);
    },
  };
}

export function createApiKeyRepository(ctx: MockContext): ApiKeyRepository {
  const { db } = ctx;

  return {
    async list(): Promise<Result<readonly ApiKey[]>> {
      return ok(db.keys);
    },

    async create(i: ApiKeyInput): Promise<Result<ApiKeyCreated>> {
      if (!i.name.trim()) {
        return err("validation", 400, "", { kname: "Say what will use it." });
      }
      const t = ctx.clock.now();
      const id = nid(db, "key");
      const key: ApiKey = {
        id,
        name: i.name.trim(),
        // Cumulative.
        scopes:
          i.scope === "admin"
            ? ["read", "write", "admin"]
            : i.scope === "write"
              ? ["read", "write"]
              : ["read"],
        created: t,
        used: 0,
      };
      db.keys.push(key);
      const secret = "upk_" + [1, 2, 3, 4, 5].map((k) => hash(id + k + t).toString(36)).join("");
      pushAudit(db, t, ctx.via, "api_key.create", id);
      ctx.touch();
      // The secret is returned exactly once and is never readable again.
      return ok({ key, secret });
    },

    async revoke(id): Promise<Result<void>> {
      db.keys = db.keys.filter((k) => k.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "api_key.delete", id);
      ctx.touch();
      return ok(undefined);
    },
  };
}

export function createSsoRepository(ctx: MockContext): SsoRepository {
  const { db } = ctx;

  return {
    async get(): Promise<Result<SsoConnection | null>> {
      return ok(db.sso);
    },

    async domains(): Promise<Result<readonly SsoDomain[]>> {
      return ok(db.ssoDomains.map((d) => ({ ...d })));
    },

    async addDomain(domain: string): Promise<Result<SsoDomain>> {
      if (!can(db, "admin")) return err("forbidden", 403, "This needs the admin role.");
      const d = domain.trim().toLowerCase();
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) {
        return err("validation", 400, "Enter a domain such as example.com.");
      }
      if (db.ssoDomains.some((s) => s.domain === d)) {
        return err("conflict", 409, "That domain is already here.");
      }
      const row: SsoDomain = {
        domain: d,
        token: "upcause-verify=" + hash(d + String(ctx.clock.now())).toString(16).padStart(8, "0"),
        ok: false,
      };
      db.ssoDomains.push(row);
      pushAudit(db, ctx.clock.now(), ctx.via, "sso.domain.add", d);
      ctx.touch();
      return ok(row);
    },

    async checkDomain(domain: string): Promise<Result<SsoDomain>> {
      const row = db.ssoDomains.find((s) => s.domain === domain);
      if (!row) return err("not_found", 404, "No such domain.");
      db.ssoTries[domain] = (db.ssoTries[domain] ?? 0) + 1;
      if (db.ssoTries[domain]! < 2) {
        return err(
          "validation",
          400,
          "No TXT record at " + domain + " yet. DNS can take a few minutes: check again.",
        );
      }
      const proven = { ...row, ok: true };
      db.ssoDomains = db.ssoDomains.map((s) => (s.domain === domain ? proven : s));
      pushAudit(db, ctx.clock.now(), ctx.via, "sso.domain.prove", domain);
      ctx.touch();
      return ok(proven);
    },

    async removeDomain(domain: string): Promise<Result<void>> {
      if (!can(db, "admin")) return err("forbidden", 403, "This needs the admin role.");
      db.ssoDomains = db.ssoDomains.filter((s) => s.domain !== domain);
      pushAudit(db, ctx.clock.now(), ctx.via, "sso.domain.remove", domain);
      ctx.touch();
      return ok(undefined);
    },

    async put(i: SsoInput): Promise<Result<SsoConnection>> {
      if (meOf(db)?.role !== "owner") {
        return err("forbidden", 403, "This needs the owner role.");
      }
      const fields: Record<string, string> = {};
      if (!planOf(db).sso) fields["_"] = "Single sign-on needs the business plan.";
      if (!/^https:\/\//.test(i.issuer)) fields["issuer"] = "An https URL.";
      if (!i.client_id.trim()) fields["client_id"] = "Required.";
      if (!i.domains.join(",").trim()) fields["domains"] = "At least one email domain.";
      if (Object.keys(fields).length) return err("validation", 400, fields["_"] ?? "", fields);

      // `client_secret` is accepted and discarded; it is never echoed back.
      db.sso = {
        issuer: i.issuer.trim().replace(/\/$/, ""),
        client_id: i.client_id.trim(),
        domains: i.domains.map((x) => x.trim()).filter(Boolean),
        enforced: i.enforced,
      };
      pushAudit(db, ctx.clock.now(), ctx.via, "sso.update", db.sso.issuer);
      ctx.touch();
      return ok(db.sso);
    },
  };
}

export function createAuditRepository(ctx: MockContext): AuditRepository {
  const { db } = ctx;
  return {
    async list(q = {}): Promise<Result<Page<AuditEntry>>> {
      const items = db.audit.filter((a) => !q.via || q.via === "all" || a.via === q.via);
      return ok(page(items, q.cursor, q.limit ?? items.length));
    },
  };
}

export function createPlanRepository(ctx: MockContext): PlanRepository {
  const { db } = ctx;
  const snapshot = (): PlanSnapshot => ({
    plan: db.team.plan,
    usage: {
      monitors: db.monitors.length,
      paid_sent: db.team.paid_sent,
      tokens: db.team.tokens,
    },
  });

  return {
    async current(): Promise<Result<PlanSnapshot>> {
      return ok(snapshot());
    },

    async setPlan(id): Promise<Result<PlanSnapshot>> {
      if (meOf(db)?.role !== "owner") {
        return err("forbidden", 403, "This needs the owner role.");
      }
      applyPlan(ctx, id, db.sub.per);
      return ok(snapshot());
    },
  };
}

export function createGroupRepository(ctx: MockContext): GroupRepository {
  const { db } = ctx;

  return {
    async list(): Promise<Result<readonly Group[]>> {
      return ok(db.groups);
    },

    async create(i: GroupInput): Promise<Result<Group>> {
      const n = i.name.trim();
      if (!n || n.length > 100) {
        return err("validation", 400, "", { gname: "1 to 100 characters." });
      }
      // The duplicate check is case-sensitive and exact.
      if (db.groups.some((g) => g.name === n)) {
        return err("conflict", 409, "", { gname: "That name is taken." });
      }
      // No trimming of leading or trailing dashes — preserve it.
      const made: Group = { id: nid(db, "g"), name: n, key: n.toLowerCase().replace(/\W+/g, "-") };
      db.groups.push(made);
      pushAudit(db, ctx.clock.now(), ctx.via, "group.create", n);
      ctx.touch();
      return ok(made);
    },

    /** The group's monitors stay and lose the group; they are never deleted with it. */
    async remove(id): Promise<Result<void>> {
      db.monitors.forEach((m) => {
        if (m.group === id) m.group = "";
      });
      db.groups = db.groups.filter((g) => g.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "group.delete", id);
      ctx.touch();
      return ok(undefined);
    },
  };
}
