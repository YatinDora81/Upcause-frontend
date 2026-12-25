/**
 * The shared kit — the A∩B primitives only (00 §6.3). The one barrel in the repo (§2), so that
 * `styles/primitives.css` has exactly one set of consumers.
 */
export {
  Icon,
  type IconProps,
  type IconName,
  type SharedIconName,
  type SiteIconName,
  type SiteOnlyIconName,
  type ConsoleIconName,
  type ConsoleOnlyIconName,
} from "./Icon";
export { Box, type BoxProps, type PrimitiveTag } from "./Box";
export { Tile, type TileProps } from "./Tile";
export { Chip, type ChipProps } from "./Chip";
export { Tag, type TagProps } from "./Tag";
export { Spinner, type SpinnerProps } from "./Spinner";
export { Button, type ButtonProps, type FakeButtonProps, type ButtonKind } from "./Button";
export { LinkButton, type LinkButtonProps } from "./LinkButton";
