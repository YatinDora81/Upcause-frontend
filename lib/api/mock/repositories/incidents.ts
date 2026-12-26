/**
 * 53 §7–§8 — the incident list, the detail read, the group ack, and the GET-safe `/ack/[id]`
 * snapshot.
 *
 * `AckRepository` lives here rather than in its own file: §2's repository list has no `ack.ts`,
 * and the snapshot is a read over `db.incidents`. See `deviations.md`.
 */

import type { AckRepository, IncidentRepository } from "../../contracts/api";
import type { Check } from "../../contracts/check";
import type { Incident, IncidentDetail } from "../../contracts/incident";
import type { Notification } from "../../contracts/notification";
import type { Page, Result } from "../../contracts/result";
import type { AckSnapshotDto } from "../../contracts/wire";
import { err, ok } from "../../contracts/result";
import { can, imon, istate, policyOf, type MockContext } from "../db";
import { checksOf } from "../engine/checks";
import { stepsFor } from "../engine/escalation";
import { acknowledge, fixAll } from "../engine/incidents";

const canAck = (db: MockContext["db"]): boolean => can(db, "member");

const page = <T>(items: readonly T[], cursor: string | undefined, limit: number): Page<T> => {
  const from = Number(cursor ?? "0") || 0;
  const slice = items.slice(from, from + limit);
  return {
    items: slice,
    cursor: from + limit < items.length ? String(from + limit) : null,
    total: items.length,
  };
};

export function createIncidentRepository(ctx: MockContext): IncidentRepository {
  const { db } = ctx;

  return {
    async list(q = {}): Promise<Result<Page<Incident>>> {
      const text = (q.q ?? "").trim().toLowerCase();
      const items = db.incidents
        .filter(
          (i) =>
            (!q.state || q.state === "all" || istate(i) === q.state) &&
            (!text || (i.id + " " + i.name + " " + i.cause).toLowerCase().includes(text)),
        )
        // Unresolved first, then newest `started` first.
        .sort((a, b) => Number(!!a.resolved) - Number(!!b.resolved) || b.started - a.started);
      return ok(page(items, q.cursor, q.limit ?? items.length));
    },

    async get(id): Promise<Result<IncidentDetail>> {
      const incident = db.incidents.find((i) => i.id === id);
      if (!incident) return err("not_found", 404, "No incident with that id.");
      const siblings = db.incidents.filter((i) => i.group === incident.group);
      const lead = siblings.find((i) => i.lead) ?? incident;
      const policy = policyOf(db, lead);
      if (!policy) return err("server", 500, "This team has no escalation policy.");
      return ok({
        incident,
        monitor: imon(db, incident),
        siblings,
        lead,
        policy,
        steps: stepsFor(policy, incident.severity),
        ledger: db.notifs.filter((n) => n.grp === incident.group),
        state: istate(incident),
      });
    },

    async acknowledgeAll(): Promise<Result<number>> {
      if (!canAck(db)) return err("forbidden", 403, "This needs the member role.");
      let n = 0;
      db.incidents.forEach((i) => {
        if (!i.resolved && !i.acked) {
          acknowledge(db, i, ctx.via, ctx.clock.now());
          n++;
        }
      });
      ctx.touch();
      return ok(n);
    },

    async addNote(id, text): Promise<Result<Incident>> {
      const inc = db.incidents.find((i) => i.id === id);
      if (!inc) return err("not_found", 404, "No incident with that id.");
      const trimmed = text.trim();
      if (!trimmed) return err("validation", 400, "Write a note first.");
      inc.notes = [...(inc.notes ?? []), { t: ctx.clock.now(), who: db.me, text: trimmed }];
      ctx.touch();
      return ok(inc);
    },

    async acknowledge(id, via): Promise<Result<readonly Incident[]>> {
      const inc = db.incidents.find((i) => i.id === id);
      if (!inc) return err("not_found", 404, "No incident with that id.");
      const touched = acknowledge(db, inc, via, ctx.clock.now());
      ctx.touch();
      return ok(touched);
    },

    async resolveAll(): Promise<Result<readonly Incident[]>> {
      const resolved = fixAll(db, ctx.clock.now());
      ctx.touch();
      return ok(resolved);
    },

    async ledger(group): Promise<Result<readonly Notification[]>> {
      return ok(db.notifs.filter((n) => n.grp === group));
    },

    /** Evidence is kept for failed checks only (53 §8.6) — inside the incident's own window. */
    async evidence(id): Promise<Result<readonly Check[]>> {
      const inc = db.incidents.find((i) => i.id === id);
      if (!inc) return err("not_found", 404, "No incident with that id.");
      const m = imon(db, inc);
      if (m.gone) return ok([]);
      const to = inc.resolved ?? ctx.clock.now();
      return ok(
        checksOf(m, 200, ctx.clock.now()).filter(
          (c) => !c.ok && c.at >= inc.started - 1000 && c.at <= to + 1000,
        ),
      );
    },
  };
}

export function createAckRepository(ctx: MockContext): AckRepository {
  const { db } = ctx;
  return {
    /** ZERO side effects: mail scanners open links, so only the button acknowledges. */
    async snapshot(id): Promise<Result<AckSnapshotDto | null>> {
      const inc = db.incidents.find((i) => i.id === id);
      if (!inc) return ok(null);
      return ok({
        id: inc.id,
        name: inc.name,
        cause: inc.cause,
        settled: !!(inc.acked || inc.resolved),
      });
    },
  };
}
