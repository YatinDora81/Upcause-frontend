/**
 * The plan's monitor limit (§19). Monitors over it are paused, newest first, and none is
 * deleted. A bigger plan starts them again.
 */

import { PLANS, type PlanId } from "@/lib/constants/domain";
import type { Monitor } from "../../contracts/monitor";
import { planOf, type Db } from "../db";

export const wouldPause = (db: Db, pid: PlanId): readonly Monitor[] =>
  [...db.monitors].sort((a, b) => a.created - b.created).slice(PLANS[pid].monitors);

export const applyLimit = (db: Db): void => {
  const over = new Set(wouldPause(db, db.team.plan).map((m) => m.id));
  db.monitors.forEach((m) => {
    m.byplan = over.has(m.id);
  });
};

export const runningCount = (db: Db): number => db.monitors.filter((m) => !m.byplan).length;

export const heldCount = (db: Db): number => db.monitors.filter((m) => m.byplan).length;

export const paceOf = (db: Db, m: Pick<Monitor, "type" | "interval">): number =>
  m.type === "cron" ? m.interval : Math.max(m.interval, planOf(db).min);
