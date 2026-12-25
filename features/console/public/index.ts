/**
 * The three pages outside the console shell. A barrel, like `shell/` and `providers/` — see
 * deviations.md 2026-12-25 § 42: one fixed set, imported only by the three `(bare)` routes.
 */

export { PlansView } from "./PlansView";
export {
  PublicStatusPage,
  StatusSkeleton,
  type PublicStatusPageProps,
} from "./PublicStatusPage";
export { StatusBanner, type StatusBannerProps } from "./StatusBanner";
export { ComponentRow, type ComponentRowProps } from "./ComponentRow";
export { UpdatesList, type UpdatesListProps } from "./UpdatesList";
export { UpdatedAt, type UpdatedAtProps } from "./UpdatedAt";
export { SubscribeForm, type SubscribeFormProps } from "./SubscribeForm";
export { AcknowledgeView, AckSkeleton, type AcknowledgeViewProps } from "./AcknowledgeView";
export { AcknowledgeButton, type AcknowledgeButtonProps } from "./AcknowledgeButton";
export { ACK_COPY, PLANS_COPY, STATUS_COPY, type BannerCopy } from "./public.copy";
