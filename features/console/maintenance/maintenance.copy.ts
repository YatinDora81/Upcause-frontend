/**
 * 54 §11.2 — every string the Maintenance view prints, verbatim, plus the two label builders
 * the table cells need.
 */

import type { MaintenanceRepeat, MaintenanceScope, MaintenanceState } from "@/lib/api/contracts";
import type { FieldOption } from "@/features/console/kit";
import { cap } from "@/lib/format/text";

export const MAINTENANCE_COPY = {
  title: "Maintenance",
  lede: "Planned work, without the pages. Results inside a window are kept with a flag and left out of uptime.",
  newWindow: "New window",
  remove: "Delete",

  columns: {
    covers: "Covers",
    when: "When",
    repeats: "Repeats",
    timezone: "Timezone",
    state: "State",
    /** The sixth header is deliberately empty. */
    actions: "",
  },

  empty: {
    title: "No maintenance planned",
    description:
      "Add a window for a monitor, a group, a tag or everything. Inside it no incident opens and no escalation step fires.",
  },

  dialogTitle: "New maintenance window",
  submit: "Create window",

  labels: {
    scope: "Covers",
    group: "Group",
    tag: "Tag",
    monitor: "Monitor",
    from: "Starts",
    to: "Ends",
    repeat: "Repeats",
    note: "Note",
  },

  notePlaceholder: "Weekly deploy window",

  created: "Window created.",
  deleted: "Window deleted.",
  activeNow: "Active now",
} as const;

export const SCOPE_OPTIONS: readonly FieldOption[] = [
  ["all", "All monitors"],
  ["group", "A group"],
  ["tag", "A tag"],
  ["monitor", "One monitor"],
];

export const REPEAT_OPTIONS: readonly FieldOption[] = [
  ["none", "Once"],
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
];

interface Named {
  readonly id: string;
  readonly name: string;
}

/**
 * The words for a window's scope. `scopeText()` lives in `engine/windows.ts`, which takes the
 * mutable `Db` and is import-banned outside the seam, and `WindowOccurrence` carries no label —
 * so the same four strings are rebuilt here over the lists the view already holds.
 * See `deviations.md` 2026-12-25 §61.
 */
export const scopeText = (
  w: { readonly scope: MaintenanceScope; readonly sid: string },
  groups: readonly Named[],
  monitors: readonly Named[],
): string =>
  w.scope === "all"
    ? "All monitors"
    : w.scope === "group"
      ? "Group: " + (groups.find((g) => g.id === w.sid)?.name || "deleted")
      : w.scope === "tag"
        ? "#" + w.sid
        : monitors.find((m) => m.id === w.sid)?.name || "A deleted monitor";

/** Seed data writes `repeat: ""`, which `cap("")` renders as an empty cell (54 §11.2). */
export const repeatText = (repeat: MaintenanceRepeat): string =>
  repeat === "none" ? "Once" : cap(repeat);

export const stateText = (state: MaintenanceState): string =>
  state === "active" ? MAINTENANCE_COPY.activeNow : cap(state);

export const stateTone = (state: MaintenanceState): string =>
  state === "active" ? "active" : "paused";
