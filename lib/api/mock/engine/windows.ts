/**
 * 51 §7.14 — maintenance windows: the occurrence that is running or comes next, what a window
 * covers, and the words for its scope.
 */

import type { Ms } from "@/lib/clock";
import { DAY } from "@/lib/format/time";
import { groupName, monOf, type Db } from "../db";
import type { MaintenanceWindow, WindowOccurrence } from "../../contracts/maintenance";
import type { Monitor } from "../../contracts/monitor";
import type { MaintenanceRepeat } from "../../contracts/scalars";

/** `monthly` is a flat 30 days, deliberately, not a calendar month. Keep it. */
const STEP: Readonly<Partial<Record<MaintenanceRepeat, number>>> = {
  daily: DAY,
  weekly: 7 * DAY,
  monthly: 30 * DAY,
};

/** The occurrence of a window that is running or comes next. */
export function winNow(w: MaintenanceWindow, now: Ms): WindowOccurrence {
  let a = w.from;
  let b = w.to;
  const step = STEP[w.repeat];
  if (step) {
    while (b <= now) {
      a += step;
      b += step;
    }
  }
  return { ...w, from: a, to: b, state: b <= now ? "ended" : a <= now ? "active" : "upcoming" };
}

export const covers = (
  w: Pick<MaintenanceWindow, "scope" | "sid">,
  m: Pick<Monitor, "id" | "group" | "tags">,
): boolean =>
  w.scope === "all" ||
  (w.scope === "monitor" && w.sid === m.id) ||
  (w.scope === "group" && w.sid === m.group) ||
  (w.scope === "tag" && m.tags.includes(w.sid));

export const scopeText = (db: Db, w: Pick<MaintenanceWindow, "scope" | "sid">): string =>
  w.scope === "all"
    ? "All monitors"
    : w.scope === "group"
      ? "Group: " + (groupName(db, w.sid) || "deleted")
      : w.scope === "tag"
        ? "#" + w.sid
        : (monOf(db, w.sid)?.name ?? "A deleted monitor");
