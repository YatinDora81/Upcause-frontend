/** 54 §11.1 — the team's tools. The token, URL and signing secret go in and are never read back. */

import type { IntegrationRepository } from "../../contracts/api";
import type { Integration, IntegrationInput, IntegrationTest } from "../../contracts/integration";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import { pushAudit, type MockContext } from "../db";
import { nid } from "../engine/ids";
import { inUse } from "./oncall";

export function createIntegrationRepository(ctx: MockContext): IntegrationRepository {
  const { db } = ctx;

  return {
    async list(): Promise<Result<readonly Integration[]>> {
      return ok(db.integrations);
    },

    async create(i: IntegrationInput): Promise<Result<Integration>> {
      const name = i.name.trim();
      let hint = name;
      const fields: Record<string, string> = {};
      if (!hint || hint.length > 100) fields["iname"] = "1 to 100 characters.";

      if (i.kind === "slack_app") {
        if (!/^xoxb-/.test(i.token)) fields["token"] = "A bot token starts with xoxb-.";
        if (!i.channel.trim()) fields["channel"] = "The channel to post in.";
        hint = i.channel.trim();
      } else if (i.kind === "discord" || i.kind === "webhook") {
        try {
          const u = new URL(i.url);
          if (u.protocol !== "https:") throw new Error("not https");
          hint = u.hostname;
        } catch {
          fields["url"] = "An https address.";
        }
        if (i.kind === "webhook" && i.secret.length < 16) {
          fields["secret"] = "At least 16 characters.";
        }
      } else {
        if (!/^-?\d+$/.test(i.chat_id.trim())) fields["chat_id"] = "The numeric id of the chat.";
        else hint = "chat " + i.chat_id.trim();
      }
      if (Object.keys(fields).length) return err("validation", 400, "", fields);

      const made: Integration = { id: nid(db, "int"), kind: i.kind, name, hint };
      db.integrations.push(made);
      pushAudit(db, ctx.clock.now(), ctx.via, "integration.create", name);
      ctx.touch();
      return ok(made);
    },

    async test(id): Promise<Result<IntegrationTest>> {
      const n = db.integrations.find((x) => x.id === id);
      if (!n) return err("not_found", 404, "No integration with that id.");
      // The two-stage "on its way" / "Accepted by …" toasts are the dialog's, not the API's.
      return ok({ accepted: true, name: n.name, kind: n.kind });
    },

    async remove(id): Promise<Result<void>> {
      if (inUse(db.policies, "integration", id)) {
        return err("conflict", 409, "In use: a policy step still targets this integration.");
      }
      db.integrations = db.integrations.filter((x) => x.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "integration.delete", id);
      ctx.touch();
      return ok(undefined);
    },
  };
}
