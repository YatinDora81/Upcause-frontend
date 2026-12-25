/**
 * 51 §7.2–7.5 — which route an incident walks, who that route reaches, and the ledger row that
 * is written before every send.
 */

import type { Ms } from "@/lib/clock";
import { PAID, PROVIDER, KIND_CH } from "@/lib/constants/channels";
import type { ChannelId } from "@/lib/constants/channels";
import { planOf, policyOf, userOf, type Db } from "../db";
import type { Incident } from "../../contracts/incident";
import type { Notification, ResolvedTarget } from "../../contracts/notification";
import type { Policy, PolicyStep } from "../../contracts/policy";
import type { PersonalChannel, Severity, SkipReason } from "../../contracts/scalars";
import { nid } from "./ids";
import { shiftAt } from "./oncall";
import { noise } from "./rng";

/**
 * A warning walks only the warning route. With none, the first step's people are told, without
 * paid channels — and with `channels: []` rather than `undefined`, which `person()` then
 * widens back to `["push", "email"]`.
 */
export const stepsFor = (p: Policy, sev: Severity): PolicyStep[] => {
  const w = sev === "warning";
  const s = p.steps.filter((x) => (x.sev === "warning") === w);
  if (s.length || !w) return s;
  const f = p.steps.find((x) => x.sev !== "warning");
  return f
    ? [
        {
          wait: 0,
          sev: "warning",
          targets: f.targets.map((g) => ({
            ...g,
            channels: (g.channels ?? []).filter((c) => !PAID.includes(c)),
          })),
        },
      ]
    : [];
};

const DEFAULT_CHANNELS: readonly PersonalChannel[] = ["push", "email"];

export function targetsFor(
  db: Db,
  p: Policy,
  sev: Severity,
  i: number,
  t: Ms,
  tz: string,
): ResolvedTarget[] {
  const st = stepsFor(p, sev)[i];
  const out: ResolvedTarget[] = [];
  const seen: Record<string, 1> = {};
  if (!st) return out;

  const add = (o: ResolvedTarget): void => {
    const k = [o.user, o.integration, o.contact, o.channel].join(":");
    if (!seen[k]) {
      seen[k] = 1;
      out.push(o);
    }
  };

  const person = (uid: string, chans: readonly PersonalChannel[] | undefined): void => {
    const u = userOf(db, uid);
    if (!u) return;
    (chans && chans.length ? chans : DEFAULT_CHANNELS).forEach((ch) => {
      if (ch === "email") {
        add({
          user: uid,
          channel: ch,
          hint: u.email[0] + "…" + u.email.slice(u.email.indexOf("@")),
        });
        return;
      }
      const kind = ch === "push" || ch === "telegram" ? ch : "phone";
      // An unverified contact is never used for paging.
      const cs = db.contacts.filter((c) => c.user === uid && c.kind === kind && c.verified);
      (kind === "push" ? cs : cs.slice(0, 1)).forEach((c) =>
        add({
          user: uid,
          contact: c.id,
          channel: ch,
          hint: kind === "phone" ? "…" + c.address.slice(-4) : c.label,
        }),
      );
    });
  };

  st.targets.forEach((g) => {
    if (g.kind === "integration") {
      const n = db.integrations.find((x) => x.id === g.id);
      if (n) add({ integration: n.id, channel: KIND_CH[n.kind], hint: n.name });
    } else if (g.kind === "schedule") {
      const sc = db.schedules.find((x) => x.id === g.id);
      const sh = sc ? shiftAt(sc, t, tz) : null;
      if (sh) person(sh.user, g.channels);
    } else {
      person(g.id, g.channels);
    }
  });
  return out;
}

/** One ledger row per group, step, address and channel, written BEFORE the send. */
export function fire(db: Db, inc: Incident, i: number, t: Ms, tz: string): void {
  const warn = inc.severity === "warning";
  const policy = policyOf(db, inc);
  if (policy) {
    targetsFor(db, policy, inc.severity, i, t, tz).forEach((g) => {
      const paid = PAID.includes(g.channel);
      const skip: SkipReason = paid
        ? planOf(db).paid === 0
          ? "plan"
          : db.team.paid_sent >= planOf(db).paid
            ? "quota"
            : ""
        : "";
      if (paid && !skip) db.team.paid_sent++;
      // Property order is load-bearing: `nid` increments db.seq before `noise(db.seq)` is read.
      const row: Notification = {
        id: nid(db, "ntf"),
        grp: inc.group,
        kind: "down",
        step: warn ? 0 : i + 1,
        ...g,
        provider: skip ? "" : PROVIDER[g.channel as ChannelId],
        status: skip ? "skipped" : "sent",
        reason: skip,
        at: t,
        sent_at: skip ? 0 : t + 300 + Math.round(noise(db.seq) * 1500),
      };
      db.notifs.push(row);
    });
  }
  inc.step = i;
  inc.stepAt = t;
}

/** The recovery list is built from what was really sent, and is never a phone call. */
export function recover(db: Db, inc: Incident, t: Ms): void {
  const seen: Record<string, 1> = {};
  db.notifs
    .filter(
      (n) =>
        n.grp === inc.group && n.kind === "down" && n.status === "sent" && n.channel !== "call",
    )
    .forEach((n) => {
      const k = [n.user, n.integration, n.contact, n.channel].join(":");
      if (seen[k]) return;
      seen[k] = 1;
      db.notifs.push({ ...n, id: nid(db, "ntf"), kind: "up", step: 0, at: t, sent_at: t + 400 });
    });
}

/**
 * Replays the ledger for one seeded incident. Order across incidents matters: `fire` consumes
 * `db.seq` and `db.team.paid_sent`, so the oldest-first, leaders-only pass in `seed()` is what
 * fixes both counters (§5.8).
 */
export function seedLedger(db: Db, inc: Incident, tz: string): void {
  const policy = policyOf(db, inc);
  if (!policy) return;
  const steps = stepsFor(policy, inc.severity);
  let t = inc.paged ?? inc.detected + 2000;
  for (let i = 0; i < steps.length; i++) {
    if ((inc.acked && inc.acked < t) || (inc.resolved && inc.resolved < t)) break;
    fire(db, inc, i, t, tz);
    t += (steps[i]?.wait ?? 0) * 1000;
    if (inc.severity === "warning") break;
  }
  if (inc.resolved) recover(db, inc, inc.resolved + 2000);
}
