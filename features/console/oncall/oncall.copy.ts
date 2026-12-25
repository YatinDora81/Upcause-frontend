/**
 * 54 §10 — every string the three On-call tabs print, verbatim, plus the two label builders
 * the policy cards need.
 */

import type {
  ChannelId,
  Integration,
  PersonalChannel,
  PolicyStep,
  Schedule,
  TargetGroup,
  TeamMember,
} from "@/lib/api/contracts";
import type { FieldOption } from "@/features/console/kit";
import { KIND_CH, KIND_LABEL } from "@/lib/constants/channels";
import { two } from "@/lib/format/time";

export const ONCALL_COPY = {
  /** 54 §10.1. The shared `on-call/layout.tsx` owns `PageHead` and prints the title only;
   *  the lede and the per-tab header action are recorded in deviations.md §62. */
  lede: "Who is told, how, and how long to wait before trying someone else.",

  schedules: {
    newSchedule: "New schedule",
    onCallNow: "On call now",
    nobody: "Nobody",
    notStarted: "The rotation has not started",
    override: " (override)",
    removedPerson: "Removed person",
    overridesHeading: "Overrides",
    covers: " covers ",
    to: " to ",
    remove: "Remove",
    addOverride: "Add an override",
    del: "Delete",
    empty: {
      title: "No schedule yet",
      description:
        "A schedule is a rotation: who is on call, and when it hands over. Without one, a policy can still page named people.",
    },
    confirm: { text: "Delete this schedule?", ok: "Delete schedule" },
    deleted: "Deleted.",
    overrideRemoved: "Override removed.",
  },

  scheduleForm: {
    title: "New schedule",
    submit: "Create schedule",
    name: "Name",
    namePreset: "Primary",
    tz: "Timezone",
    start: "First shift starts",
    handoff: "Handoff time",
    handoffPreset: "09:00",
    days: "Days per shift",
    daysPreset: "7",
    members: "People, in rotation order",
    created: "Schedule created.",
  },

  overrideForm: {
    title: "Add an override",
    submit: "Add override",
    user: "Who covers",
    from: "From",
    to: "To",
    added: "Override added. It wins over the rotation.",
  },

  policies: {
    newPolicy: "New policy",
    defaultChip: "Default",
    atOnce: "at once",
    edit: "Edit",
    del: "Delete",
    runsOnce: "It runs once.",
    acknowledges: " It stops the moment a person acknowledges. Used by ",
    confirmOk: "Delete policy",
    deleted: "Deleted.",
  },

  editor: {
    titleNew: "New policy",
    titleEdit: "Edit policy",
    name: "Name",
    repeat: "If nobody acknowledges",
    useDefault: "Use it for monitors that have no policy of their own",
    warningRoute: "Warning route",
    warningNote: "Runs once, for warnings.",
    thenWait: "then wait",
    min: " min",
    remove: "Remove",
    whoToTell: "Who to tell",
    removeTarget: "Remove this target",
    addSomeone: "Add someone",
    addStep: "Add a step",
    addWarning: "Add a warning route",
    save: "Save policy",
    saved: "Policy saved.",
  },

  contacts: {
    howToReachMe: "How to reach me",
    kind: "Kind",
    where: "Where",
    state: "State",
    /** The fourth header is deliberately empty. */
    actions: "",
    verify: "Verify",
    codePlaceholder: "6 digits",
    codeLabel: "The 6-digit code",
    sendCode: "Send me a code",
    remove: "Remove",
    empty: {
      title: "Email only, for now",
      description:
        "Add a phone to be reached by SMS, WhatsApp and calls. Email works already.",
    },
    addAPhone: "Add a phone",
    phonePlaceholder: "+14155550123",
    phoneLabel: "Phone number in international format",
    addPhone: "Add phone",
    phoneHint:
      "A phone is used only after a code is confirmed. A code is valid for 10 minutes and five tries.",
    alwaysOn: "Always on",
    email: "Email",
    push: "Push",
    telegram: "Telegram",
    linked: "Linked",
    linkTelegram: "Link Telegram",
    pushNote: "Push devices register themselves from the mobile app.",
    added: "Added. Verify it before it can be used.",
    verified: "Verified.",
    removed: "Removed.",
    telegramLinked: "Telegram linked.",
    tgLede:
      "Open this link and press Start. The chat that sends us the code becomes your contact.",
    tgStart: "I pressed Start (demo)",
  },
} as const;

/** 54 §10.3 — `[[0, "Run once"], [1, "Start over once"], …]`. */
export const REPEAT_OPTIONS: readonly FieldOption[] = [
  ["0", "Run once"],
  ["1", "Start over once"],
  ["2", "Start over twice"],
  ["3", "Start over 3 times"],
];

/** `stat("From " + dayS(s.from), name, "for " + sc.days + " days")`. */
export const fromLabel = (day: string): string => "From " + day;
export const forDays = (days: number): string => "for " + days + " days";

/** `"until Fri 2 Jan, 09:00"`, with `" (override)"` appended when the shift is one. */
export const untilText = (day: string, clock: string, override: boolean): string =>
  "until " + day + ", " + clock + (override ? ONCALL_COPY.schedules.override : "");

/** 54 §10.2 — the `<p class="lab">` under the stat row. */
export const rotationLine = (
  names: readonly string[],
  days: number,
  handoff: number,
  tz: string,
): string =>
  names.join(", then ") +
  ". " +
  days +
  " days each, handoff at " +
  two(Math.floor(handoff / 60)) +
  ":" +
  two(handoff % 60) +
  " (" +
  tz +
  "). Handoffs stay at the same local time all year.";

/** 54 §10.3 — the per-step timing label for step `i` (0-based) of the critical ladder. */
export const afterSilence = (wait: string): string => "after " + wait + " of silence";

export const warningLine = (targets: string): string =>
  "Warnings go to " +
  targets +
  ", once. Nobody is phoned for a warning unless the policy says so.";

/** 54 §10.3 — "It runs once." / "…it starts over once." / "…it starts over 3 times." */
export const repeatLine = (repeat: number, used: number): string =>
  (repeat
    ? "If nobody acknowledges, it starts over " + (repeat === 1 ? "once" : repeat + " times") + "."
    : ONCALL_COPY.policies.runsOnce) +
  ONCALL_COPY.policies.acknowledges +
  used +
  " " +
  (used === 1 ? "monitor" : "monitors") +
  ".";

export const confirmPolicyText = (name: string): string => "Delete the policy " + name + "?";

/** 54 §10.4 — the curly quotes are the source's; the full stop sits outside the closing one. */
export const demoCodeToast = (code: string): string =>
  "Demo: the text would read “Your uptime code is " + code + "”.";

export const pushDevices = (count: number): string =>
  count + " registered " + (count === 1 ? "device" : "devices");

/** `aria-label="Minutes to wait after step {n}"` — `n` is the 1-based CRITICAL step number. */
export const waitLabel = (step: number): string => "Minutes to wait after step " + step;

export const stepLabel = (step: number): string => "Step " + step;

export interface OncallLists {
  readonly schedules: readonly Schedule[];
  readonly users: readonly TeamMember[];
  readonly integrations: readonly Integration[];
}

/**
 * 54 §10.3 — `describe(g)`. The engine's own copy takes the mutable `Db`, which is import-banned
 * outside the seam, so the three strings are rebuilt here over the lists the view already holds.
 * See `deviations.md` 2026-12-25 §63.
 */
export const describe = (g: TargetGroup, lists: OncallLists): string =>
  g.kind === "schedule"
    ? "whoever is on call for " +
      (lists.schedules.find((s) => s.id === g.id)?.name || "a deleted schedule")
    : g.kind === "user"
      ? lists.users.find((u) => u.id === g.id)?.name || "a removed person"
      : lists.integrations.find((n) => n.id === g.id)?.name || "a deleted integration";

/** 54 §10.3 — `name(id)` inside `schedulesView`. */
export const personName = (id: string, users: readonly TeamMember[]): string =>
  users.find((u) => u.id === id)?.name || ONCALL_COPY.schedules.removedPerson;

/**
 * 54 §10.3 — `stepCh(s)`. An integration target contributes exactly one channel, looked up from
 * its kind; a person or schedule target with no explicit channels defaults to `push` + `email`.
 */
export const stepChannels = (
  step: PolicyStep,
  integrations: readonly Integration[],
): readonly ChannelId[] => {
  const all = step.targets.flatMap((g): readonly (ChannelId | undefined)[] => {
    if (g.kind === "integration") {
      const kind = integrations.find((x) => x.id === g.id)?.kind;
      return [kind === undefined ? undefined : KIND_CH[kind]];
    }
    const channels: readonly PersonalChannel[] = g.channels ?? [];
    return channels.length ? channels : ["push", "email"];
  });
  return [...new Set(all)].filter((c): c is ChannelId => c !== undefined);
};

/** 54 §10.3 — the target picker: schedules, then people, then integrations. */
export const whoOptions = (lists: OncallLists): readonly FieldOption[] => [
  ...lists.schedules.map((s): FieldOption => ["schedule:" + s.id, "On call: " + s.name]),
  ...lists.users.map((u): FieldOption => ["user:" + u.id, u.name]),
  ...lists.integrations.map((n): FieldOption => [
    "integration:" + n.id,
    n.name + " (" + KIND_LABEL[n.kind] + ")",
  ]),
];
