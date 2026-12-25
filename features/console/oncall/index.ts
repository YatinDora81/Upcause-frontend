/** The On-call slice (54 §10): schedules, escalation policies and my contacts. One barrel (§2). */

export { SchedulesView } from "./SchedulesView";
export { ScheduleCard, type ScheduleCardProps } from "./ScheduleCard";
export { NextShift, type NextShiftProps } from "./NextShift";
export { ScheduleForm, openScheduleForm, type ScheduleFormProps } from "./ScheduleForm";
export { OverrideForm, openOverrideForm, type OverrideFormProps } from "./OverrideForm";

export { PoliciesView } from "./PoliciesView";
export { PolicyCard, type PolicyCardProps } from "./PolicyCard";
export {
  PolicyEditor,
  openEditPolicy,
  openNewPolicy,
  type PolicyEditorProps,
} from "./PolicyEditor";
export * from "./policy-draft";

export { ContactsView } from "./ContactsView";
export {
  PhoneForm,
  TelegramLink,
  dropCode,
  holdCode,
  openTelegramLink,
  type TelegramLinkProps,
} from "./ContactForms";
export { VerifyCodeForm, type VerifyCodeFormProps } from "./VerifyCodeForm";

export {
  ONCALL_COPY,
  REPEAT_OPTIONS as POLICY_REPEAT_OPTIONS,
  afterSilence,
  confirmPolicyText,
  demoCodeToast,
  describe,
  forDays,
  fromLabel,
  personName,
  pushDevices,
  repeatLine,
  rotationLine,
  stepChannels,
  stepLabel,
  untilText,
  waitLabel,
  warningLine,
  whoOptions,
  type OncallLists,
} from "./oncall.copy";
