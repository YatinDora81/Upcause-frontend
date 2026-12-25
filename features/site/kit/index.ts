/**
 * The marketing surface's section scaffolding (architecture §6.2). A barrel, like
 * `components/kit`, because every one of the eleven sections renders the same four shapes.
 * Everything else under `features/site/**` is imported by path.
 */
export { Wrap, type WrapProps } from "./Wrap";
export { Section, type SectionProps } from "./Section";
export { SectionHead, type SectionHeadProps } from "./SectionHead";
export { Body, type BodyProps, type BodyTag } from "./Body";
export { Ticks, type TicksProps } from "./Ticks";
export { FakeButton, type FakeButtonProps } from "./FakeButton";
export {
  JoinField,
  type JoinFieldProps,
  type JoinFieldMessage,
  type JoinLabelMode,
} from "./JoinField";
