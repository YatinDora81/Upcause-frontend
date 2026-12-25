/**
 * 51 §3 — the id counters. All three MUTATE `db`, so they are handler-only: calling one during
 * render drifts ids between renders and between the server and the browser (§5.8).
 */

import type { Db } from "../db";

/** `nid("ntf")` → `"ntf_101"`. Consumes `db.seq`. */
export const nid = (db: Db, prefix: string): string => prefix + "_" + ++db.seq;

/** `openIncident` uses this counter, deliberately **not** `nid` (51 §7.6). */
export const nextIncidentId = (db: Db): string => "inc_" + ++db.incN;

/** `addMonitor` uses this counter, also not `nid` (53 §5.4). */
export const nextMonitorId = (db: Db): string => "m_" + ++db.monN;
