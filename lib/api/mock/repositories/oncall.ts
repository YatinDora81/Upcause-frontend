/**
 * 54 §10 — schedules, overrides, escalation policies and my contacts.
 *
 * The verification code lives in this closure rather than in `Db`: the source kept it in
 * `ui.code` / `ui.tries`, which is store state the API seam cannot see. A real backend keeps it
 * server-side too, so this is the faithful home for it. See `deviations.md`.
 */

import { PAID } from "@/lib/constants/channels";
import type { OncallRepository } from "../../contracts/api";
import type { Policy, PolicyInput } from "../../contracts/policy";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import type { OverrideInput, Schedule, ScheduleInput, Shift } from "../../contracts/schedule";
import type { ContactInput, ContactMethod, VerificationCodeSent } from "../../contracts/team";
import { planOf, pushAudit, type MockContext } from "../db";
import { nid } from "../engine/ids";
import { shiftAt } from "../engine/oncall";
import { hash, noise } from "../engine/rng";

const PHONE = /^\+[1-9][0-9]{7,14}$/;
const MAX_TRIES = 5;

/** A policy step still pointing at this schedule or integration blocks the delete (54 §10.2). */
export const inUse = (policies: readonly Policy[], kind: string, id: string): boolean =>
  policies.some((p) => p.steps.some((s) => s.targets.some((g) => g.kind === kind && g.id === id)));

export function createOncallRepository(ctx: MockContext): OncallRepository {
  const { db } = ctx;
  /** contactId → the six digits last sent, and how many wrong tries have been made. */
  const codes = new Map<string, { code: string; tries: number }>();

  const schedule = (id: string): Schedule | undefined => db.schedules.find((s) => s.id === id);
  const contact = (id: string): ContactMethod | undefined => db.contacts.find((c) => c.id === id);

  return {
    async schedules(): Promise<Result<readonly Schedule[]>> {
      return ok(db.schedules);
    },

    async putSchedule(i: ScheduleInput): Promise<Result<Schedule>> {
      const fields: Record<string, string> = {};
      if (!i.name.trim()) fields["name"] = "Give it a name.";
      if (!/^\d{4}-\d\d-\d\d$/.test(i.start)) fields["start"] = "Pick a date.";
      if (!(i.days >= 1 && i.days <= 365)) fields["days"] = "1 to 365.";
      if (!i.members.length) fields["members"] = "At least one person.";
      if (Number.isNaN(i.handoff)) fields["handoff"] = "A time like 09:00.";
      if (Object.keys(fields).length) return err("validation", 400, "", fields);

      const existing = i.id ? schedule(i.id) : undefined;
      const data = {
        name: i.name.trim(),
        tz: i.tz,
        start: i.start,
        handoff: i.handoff,
        days: i.days,
        members: i.members,
      };
      const saved: Schedule = existing
        ? Object.assign(existing, data)
        : { id: nid(db, "sch"), ...data, overrides: [] };
      if (!existing) db.schedules.push(saved);
      pushAudit(db, ctx.clock.now(), ctx.via, "schedule.put", saved.name);
      ctx.touch();
      return ok(saved);
    },

    async deleteSchedule(id): Promise<Result<void>> {
      if (inUse(db.policies, "schedule", id)) {
        return err("conflict", 409, "In use: a policy step still targets this schedule.");
      }
      db.schedules = db.schedules.filter((s) => s.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "schedule.delete", id);
      ctx.touch();
      return ok(undefined);
    },

    async addOverride(sid, o: OverrideInput): Promise<Result<Schedule>> {
      const sc = schedule(sid);
      if (!sc) return err("not_found", 404, "No schedule with that id.");
      if (!(o.to > o.from) || o.to - o.from > 90 * 864e5) {
        // The source attaches this to `to` even when `from` is the bad value.
        return err("validation", 400, "", { to: "After the start, and at most 90 days later." });
      }
      sc.overrides.push({ id: nid(db, "ovr"), user: o.user, from: o.from, to: o.to });
      pushAudit(db, ctx.clock.now(), ctx.via, "schedule.override", sc.id);
      ctx.touch();
      return ok(sc);
    },

    async deleteOverride(sid, oid): Promise<Result<Schedule>> {
      const sc = schedule(sid);
      if (!sc) return err("not_found", 404, "No schedule with that id.");
      sc.overrides = sc.overrides.filter((o) => o.id !== oid);
      pushAudit(db, ctx.clock.now(), ctx.via, "schedule.override_delete", sc.id);
      ctx.touch();
      return ok(sc);
    },

    /** Computed, never stored. The VIEWER's timezone, not `schedule.tz` (51 §7.1). */
    async shiftAt(sid, at): Promise<Result<Shift | null>> {
      const sc = schedule(sid);
      if (!sc) return err("not_found", 404, "No schedule with that id.");
      return ok(shiftAt(sc, at, ctx.clock.timeZone()));
    },

    async policies(): Promise<Result<readonly Policy[]>> {
      return ok(db.policies);
    },

    async putPolicy(i: PolicyInput): Promise<Result<readonly Policy[]>> {
      const fields: Record<string, string> = {};
      const crit = i.steps.filter((s) => s.sev !== "warning");
      if (!i.name || i.name.length > 100) fields["name"] = "1 to 100 characters.";
      // The three form-level messages are an else-if chain and stay mutually exclusive.
      if (!crit.length || crit.length > 10) {
        fields["_"] = "A policy needs 1 to 10 steps, plus at most one warning route.";
      } else if (i.steps.some((s) => !s.targets.length || s.targets.length > 20)) {
        fields["_"] = "Each step tells 1 to 20 people or tools.";
      } else if (
        !planOf(db).paid &&
        i.steps.some((s) => s.targets.some((g) => (g.channels ?? []).some((c) => PAID.includes(c))))
      ) {
        fields["_"] = "SMS, WhatsApp and calls need the pro plan.";
      }
      if (Object.keys(fields).length) return err("validation", 400, fields["_"] ?? "", fields);

      if (i.default) db.policies.forEach((p) => (p.default = false));
      const old = db.policies.find((p) => p.id === i.id);
      if (old) {
        const was = old.default;
        Object.assign(old, i);
        // An existing default is sticky: editing it cannot clear the flag.
        old.default = was || i.default;
      } else {
        db.policies.push({
          id: nid(db, "pol"),
          name: i.name,
          default: i.default || !db.policies.length,
          repeat: i.repeat,
          steps: i.steps,
        });
      }
      const head = db.policies[0];
      if (!db.policies.some((p) => p.default) && head) head.default = true;
      pushAudit(db, ctx.clock.now(), ctx.via, "policy.put", i.name);
      ctx.touch();
      return ok(db.policies);
    },

    async deletePolicy(id): Promise<Result<void>> {
      const p = db.policies.find((x) => x.id === id);
      if (!p) return err("not_found", 404, "No policy with that id.");
      if (p.default) {
        return err(
          "conflict",
          409,
          "Every monitor without its own policy uses this one. Make another policy the default first.",
        );
      }
      if (db.monitors.some((m) => m.policy === p.id)) {
        return err("conflict", 409, "In use: a monitor still points at this policy.");
      }
      db.policies = db.policies.filter((x) => x.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "policy.delete", p.name);
      ctx.touch();
      return ok(undefined);
    },

    async contacts(): Promise<Result<readonly ContactMethod[]>> {
      return ok(db.contacts.filter((c) => c.user === db.me));
    },

    async addContact(c: ContactInput): Promise<Result<ContactMethod>> {
      if (c.kind === "phone" && !PHONE.test(c.address.trim())) {
        return err("validation", 400, "", { phone: "International format, like +14155550123." });
      }
      const made: ContactMethod = {
        id: nid(db, "cm"),
        user: db.me,
        kind: c.kind,
        address: c.address.trim(),
        label: c.label,
        // Telegram links itself through the bot and arrives verified; a phone never does.
        verified: c.kind === "telegram",
      };
      db.contacts.push(made);
      ctx.touch();
      return ok(made);
    },

    async sendCode(contactId): Promise<Result<VerificationCodeSent>> {
      if (!contact(contactId)) return err("not_found", 404, "No contact with that id.");
      if (!planOf(db).paid) {
        return err("forbidden", 403, "SMS, WhatsApp and calls need the pro plan.");
      }
      // `Math.random()` is banned here (§5.8); the seeded PRNG gives the same six digits.
      const code = String(100000 + Math.floor(noise(hash(contactId) + ctx.clock.now()) * 9e5));
      codes.set(contactId, { code, tries: 0 });
      ctx.touch();
      return ok({ demoCode: code });
    },

    async verifyContact(contactId, code): Promise<Result<ContactMethod>> {
      const c = contact(contactId);
      if (!c) return err("not_found", 404, "No contact with that id.");
      const held = codes.get(contactId);
      if (!held) return err("validation", 400, "", { code: "Ask for a new code." });
      if (held.code !== code.trim()) {
        held.tries++;
        if (held.tries >= MAX_TRIES) {
          codes.delete(contactId);
          return err("rate_limited", 429, "Five wrong tries. Ask for a new code.");
        }
        return err("validation", 400, "", {
          code: "That is not the code. " + (MAX_TRIES - held.tries) + " tries left.",
        });
      }
      c.verified = true;
      codes.delete(contactId);
      ctx.touch();
      return ok(c);
    },

    async deleteContact(id): Promise<Result<void>> {
      db.contacts = db.contacts.filter((c) => c.id !== id);
      codes.delete(id);
      ctx.touch();
      return ok(undefined);
    },
  };
}
