/**
 * 54 §10.3 — the escalation-policy editor's draft model.
 *
 * The source kept the in-flight document in `ui.draft` and read the live DOM back into it
 * (`readDraft()`) before every mutation. `UiState.draft` is still the home, but the controls are
 * controlled, so every edit below is a pure `PolicyInput → PolicyInput` step and no DOM is read.
 */

import type {
  ChannelId,
  PersonalChannel,
  Policy,
  PolicyInput,
  PolicyStep,
  TargetGroup,
  TargetKind,
} from "@/lib/api/contracts";
import { PCH } from "@/lib/constants/channels";

/** New steps default to 300 s = 5 min; a warning route is always `wait: 0`. */
export const DEFAULT_WAIT = 300;

const DEFAULT_CHANNELS: readonly PersonalChannel[] = ["push", "email"];

/** `PCH` is typed as the wider `ChannelId`; every entry in it is a `PersonalChannel` by
 *  construction (51 §2), and this narrows the list once for the whole editor. */
const isPersonal = (c: ChannelId): c is PersonalChannel =>
  c === "push" ||
  c === "email" ||
  c === "telegram" ||
  c === "sms" ||
  c === "whatsapp" ||
  c === "call";

export const PERSONAL_CHANNELS: readonly PersonalChannel[] = PCH.filter(isPersonal);

const isTargetKind = (v: string): v is TargetKind =>
  v === "integration" || v === "schedule" || v === "user";

/** 54 §10.3 — the first schedule, else me. Always `["push", "email"]`. */
export const firstTarget = (firstScheduleId: string | undefined, me: string): TargetGroup =>
  firstScheduleId === undefined
    ? { kind: "user", id: me, channels: [...DEFAULT_CHANNELS] }
    : { kind: "schedule", id: firstScheduleId, channels: [...DEFAULT_CHANNELS] };

export const newDraft = (target: TargetGroup): PolicyInput => ({
  id: "",
  name: "",
  repeat: 0,
  default: false,
  steps: [{ wait: DEFAULT_WAIT, targets: [target] }],
});

/** `ACT["edit-policy"]` — a deep clone, so cancelling leaves the stored policy untouched. */
export const draftOf = (p: Policy): PolicyInput =>
  structuredClone({
    id: p.id,
    name: p.name,
    default: p.default,
    repeat: p.repeat,
    steps: p.steps,
  });

const withSteps = (d: PolicyInput, steps: readonly PolicyStep[]): PolicyInput => ({
  ...d,
  steps: structuredClone(steps) as PolicyStep[],
});

const atStep = (d: PolicyInput, index: number, fn: (step: PolicyStep) => PolicyStep): PolicyInput =>
  withSteps(
    d,
    d.steps.map((s, k) => (k === index ? fn(s) : s)),
  );

export const setName = (d: PolicyInput, name: string): PolicyInput => ({ ...d, name });

export const setRepeat = (d: PolicyInput, repeat: number): PolicyInput => ({ ...d, repeat });

export const setDefault = (d: PolicyInput, value: boolean): PolicyInput => ({
  ...d,
  default: value,
});

/** `ACT["pol-step"]`. */
export const addStep = (d: PolicyInput, target: TargetGroup): PolicyInput =>
  withSteps(d, [...d.steps, { wait: DEFAULT_WAIT, targets: [target] }]);

/** `ACT["pol-warn"]` — the warning route is always prepended. */
export const addWarningRoute = (d: PolicyInput, target: TargetGroup): PolicyInput =>
  withSteps(d, [{ wait: 0, sev: "warning", targets: [target] }, ...d.steps]);

/** `ACT["pol-x"]`. */
export const removeStep = (d: PolicyInput, index: number): PolicyInput =>
  withSteps(
    d,
    d.steps.filter((_s, k) => k !== index),
  );

/** `ACT["pol-t"]`. */
export const addTarget = (d: PolicyInput, index: number, target: TargetGroup): PolicyInput =>
  atStep(d, index, (s) => ({ ...s, targets: [...s.targets, target] }));

/** `ACT["pol-xt"]`. */
export const removeTarget = (d: PolicyInput, index: number, at: number): PolicyInput =>
  atStep(d, index, (s) => ({ ...s, targets: s.targets.filter((_g, m) => m !== at) }));

/** Stored in seconds, typed in minutes: `Math.round((+value || 0) * 60)`. */
export const setWait = (d: PolicyInput, index: number, minutes: number): PolicyInput =>
  atStep(d, index, (s) => ({ ...s, wait: Math.round((minutes || 0) * 60) }));

/**
 * `INS["pol-who"]` — the *Who to tell* select. An integration target carries no channels, and
 * the source's re-render leaves them cleared when the picker moves back to a person.
 */
export const setTargetWho = (
  d: PolicyInput,
  index: number,
  at: number,
  value: string,
): PolicyInput => {
  const [rawKind = "", id = ""] = value.split(":");
  if (!isTargetKind(rawKind)) return d;
  return atStep(d, index, (s) => ({
    ...s,
    targets: s.targets.map((g, m) =>
      m === at
        ? { kind: rawKind, id, channels: rawKind === "integration" ? [] : (g.channels ?? []) }
        : g,
    ),
  }));
};

/** The next value is rebuilt in `PCH` order, which is the order the source read the DOM in. */
export const toggleChannel = (
  d: PolicyInput,
  index: number,
  at: number,
  channel: PersonalChannel,
  checked: boolean,
): PolicyInput =>
  atStep(d, index, (s) => ({
    ...s,
    targets: s.targets.map((g, m) =>
      m === at
        ? {
            ...g,
            channels: PERSONAL_CHANNELS.filter((c) =>
              c === channel ? checked : (g.channels ?? []).includes(c),
            ),
          }
        : g,
    ),
  }));

export const hasWarningRoute = (d: PolicyInput): boolean =>
  d.steps.some((s) => s.sev === "warning");

/** The 1-based **critical** step number of each entry; `0` for the warning route. */
export const stepNumbers = (steps: readonly PolicyStep[]): readonly number[] => {
  let n = 0;
  return steps.map((s) => (s.sev === "warning" ? 0 : ++n));
};

/** What `putPolicy` is given: the name trimmed, everything else as typed. */
export const submittable = (d: PolicyInput): PolicyInput => ({ ...d, name: d.name.trim() });
