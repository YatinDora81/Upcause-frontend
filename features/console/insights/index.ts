/** 55 §A — the Insights slice, four tabs. One barrel per directory (architecture §2). */

export { OverviewView } from "./OverviewView";
export { HealthByGroup, type HealthByGroupProps } from "./HealthByGroup";
export { TrendsView } from "./TrendsView";
export { DetectAckRecover, type DetectAckRecoverProps } from "./DetectAckRecover";
export { MapView } from "./MapView";
export { ReportsView } from "./ReportsView";
export { ReportForm, openReportForm, type ReportFormProps } from "./ReportForm";
export {
  insightsWindow,
  parseSendAt,
  regionTone,
  sendAtLabel,
  showDur,
  splitRecipients,
} from "./insights-math";
export {
  DAY_OPTIONS,
  INSIGHTS_LEDE,
  MAP as INSIGHTS_MAP_COPY,
  OVERVIEW as INSIGHTS_OVERVIEW_COPY,
  REPORTS as INSIGHTS_REPORTS_COPY,
  TRENDS as INSIGHTS_TRENDS_COPY,
} from "./insights.copy";
