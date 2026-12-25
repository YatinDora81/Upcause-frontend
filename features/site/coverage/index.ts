/** `#coverage` — every kind of check, the world map and the 55-feature list (§6.5).
 *  `UptimeBars` lives here and is imported by path from the platform slice's status page. */
export { CoverageSection } from "./CoverageSection";
export { CheckScreen, type CheckScreenProps } from "./CheckScreen";
export { MapCard } from "./MapCard";
export { Strip } from "./Strip";
export { AllFeatures } from "./AllFeatures";
export { UptimeBars, type UptimeBarsProps } from "./UptimeBars";
export {
  COVERAGE_COPY,
  API,
  CERTS,
  CERTS_CARD,
  BEATS,
  FLOW,
  MAP,
  MARKERS,
  STRIP,
  ALL_SUMMARY,
  ALL_GROUPS,
  UPTIME_DAYS,
  type AssertToken,
  type CardText,
  type Expiry,
  type FeatureGroup,
  type Marker,
  type StripCell,
} from "./coverage.data";
