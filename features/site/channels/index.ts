/** `#channels` — the same alert, nine ways (§6.5). The page imports the section; the escalation
 *  slice imports `BrandLogo`/`BrandChip` by path, because both sections draw the same marks. */
export { ChannelsSection } from "./ChannelsSection";
export { ChannelSwitcher } from "./ChannelSwitcher";
export { ChannelPreview, type ChannelPreviewProps } from "./ChannelPreview";
export { ChannelTimeline } from "./ChannelTimeline";
export { BrandLogo, type BrandLogoProps, BrandChip, type BrandChipProps } from "./BrandLogo";
export {
  CHANNELS,
  CHANNELS_COPY,
  TIMELINE,
  SENDING_MS,
  PREVIEW_IN,
  CLS,
  type Channel,
  type ChannelChip,
  type ChannelLayout,
  type BrandKey,
  type PreviewRow,
  type TimelineEntry,
} from "./channels.data";
