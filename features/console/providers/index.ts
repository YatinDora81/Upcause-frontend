/**
 * The three zero-markup clients `app/(app)/(console)/layout.tsx` mounts: the boot sequence, the
 * one-second counter and the `?url=` capture. Same reasoning as the overlays barrel —
 * deviations.md 2026-12-25 §24 and §36.
 */

export { ConsoleProvider, type ConsoleProviderProps } from "./ConsoleProvider";
export { SimulationClock } from "./SimulationClock";
export { FirstRunDialog } from "./FirstRunDialog";
