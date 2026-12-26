/**
 * 53 §4–§6 — the Monitors slice. The two `app/(app)/(console)/monitors/**` pages import the
 * two views from here and nothing else reaches in.
 */

export { MonitorsView } from "./MonitorsView";
export { MonitorDetailView } from "./MonitorDetailView";
export { SitesView } from "./SitesView";
export { MonitorsTabs } from "./MonitorsTabs";
export {
  MonitorForm,
  openMonitorForm,
  type MonitorFormProps,
  type MonitorPrefill,
  type OpenMonitorFormOptions,
} from "./MonitorForm";
