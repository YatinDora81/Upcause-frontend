/**
 * The console kit — the B-only primitives (§6.3). One barrel for the directory (§2), so a view
 * imports `@/features/console/kit` and nothing else reaches for a `.btn`/`.box`/`.tbl` class
 * name itself (§4.9).
 */

export { PageHead, type PageHeadProps } from "./PageHead";
export { Card, type CardProps } from "./Card";
export { Tabs, type TabsProps, type TabItem } from "./Tabs";
export { Table, type TableProps, type Column } from "./Table";
export {
  EmptyState,
  type EmptyStateProps,
  type EmptyTextProps,
  type EmptyPanelProps,
} from "./EmptyState";
export { Stat, type StatProps } from "./Stat";
export { StatGrid, type StatGridProps } from "./StatGrid";
export { Segmented, type SegmentedProps, type SegmentedValue } from "./Segmented";
export { KeyValue, type KeyValueProps, type KeyValueRow } from "./KeyValue";
export { Meter, type MeterProps } from "./Meter";
export { Timeline, type TimelineProps, type TimelineItem, type TimelineTone } from "./Timeline";
export { UptimeBars, UPTIME_DAYS, type UptimeBarsProps, type UptimeDay } from "./UptimeBars";
export { DayBars, dayClass, type DayBarsProps } from "./DayBars";
export { Note, type NoteProps } from "./Note";
export { Avatar, type AvatarProps } from "./Avatar";
export { Row, type RowProps } from "./Row";
export { Stack, type StackProps } from "./Stack";
export { Dot, type DotProps } from "./Dot";
export { Strip, type StripProps, type StripCheck } from "./Strip";
export { Waterfall, type WaterfallProps } from "./Waterfall";
export { Plot, type PlotProps } from "./Plot";
export { Beats, type BeatsProps } from "./Beats";
export { RegionRow, type RegionRowProps } from "./RegionRow";
export { AlertBanner, type AlertBannerProps } from "./AlertBanner";
export { CopyRow, type CopyRowProps } from "./CopyRow";
export { EventLog, type EventLogProps } from "./EventLog";
export { Shot, type ShotProps } from "./Shot";
export { WeeklyBars, WEEKLY_BARS, type WeeklyBarsProps } from "./WeeklyBars";
export { WorldMap, type WorldMapProps, type MapMarker, type MapLabel } from "./WorldMap";
export { LiveDuration, type LiveDurationProps } from "./LiveDuration";
export { IconButton, type IconButtonProps, type IconButtonVariant } from "./IconButton";

export { Form, readFormValues, type FormProps } from "./form/Form";
export { Field, type FieldProps } from "./form/Field";
export {
  fieldId,
  fieldHintId,
  fieldErrorId,
  fieldLabelId,
  specValue,
  type FieldSpec,
  type FieldOption,
  type FieldVisibility,
  type FormValue,
  type FormValues,
  type InputExtraAttrs,
  type InputFieldSpec,
  type SelectFieldSpec,
  type TextareaFieldSpec,
  type ChecksFieldSpec,
} from "./form/field-spec";
export { TextField, type TextFieldProps } from "./form/TextField";
export { SelectField, type SelectFieldProps } from "./form/SelectField";
export { TextareaField, type TextareaFieldProps } from "./form/TextareaField";
export { CheckGroupField, type CheckGroupFieldProps } from "./form/CheckGroupField";
export { FormFooter, type FormFooterProps } from "./form/FormFooter";
export { useFormErrors, type FormErrorsApi, type FormErrorMap } from "./form/useFormErrors";
