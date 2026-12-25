/** 54 §11.2 — planned work, without the pages. Every row arrives already advanced by `winNow`. */

import { DAY } from "@/lib/format/time";
import type { MaintenanceRepository } from "../../contracts/api";
import type { MaintenanceInput, WindowOccurrence } from "../../contracts/maintenance";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import { pushAudit, type MockContext } from "../db";
import { nid } from "../engine/ids";
import { scopeText, winNow } from "../engine/windows";

export function createMaintenanceRepository(ctx: MockContext): MaintenanceRepository {
  const { db } = ctx;

  return {
    async list(): Promise<Result<readonly WindowOccurrence[]>> {
      const now = ctx.clock.now();
      return ok(db.windows.map((w) => winNow(w, now)));
    },

    async create(i: MaintenanceInput): Promise<Result<WindowOccurrence>> {
      if (!(i.to > i.from) || i.to - i.from > 7 * DAY) {
        return err("validation", 400, "", { to: "After the start, and at most 7 days later." });
      }
      if (i.scope !== "all" && !i.sid) {
        return err("validation", 400, "", { scope: "There is nothing of that kind to pick yet." });
      }
      const made = {
        id: nid(db, "mw"),
        scope: i.scope,
        sid: i.sid,
        from: i.from,
        to: i.to,
        repeat: i.repeat,
        tz: i.tz,
        note: i.note.trim(),
      };
      db.windows.push(made);
      pushAudit(db, ctx.clock.now(), ctx.via, "window.create", scopeText(db, made));
      ctx.touch();
      return ok(winNow(made, ctx.clock.now()));
    },

    async remove(id): Promise<Result<void>> {
      db.windows = db.windows.filter((w) => w.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "window.delete", id);
      ctx.touch();
      return ok(undefined);
    },
  };
}
