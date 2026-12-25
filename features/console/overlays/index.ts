/**
 * The three body-level overlays. `DialogHost` and `Toaster` are mounted once by the layouts;
 * `Dialog` and `ConfirmDialog` are only reached through `lib/store/dialogStore`.
 * See deviations.md 2026-12-25 §24.
 */

export { Dialog, type DialogProps } from "./Dialog";
export { ConfirmDialog, type ConfirmDialogProps } from "./ConfirmDialog";
export { DialogHost } from "./DialogHost";
export { Toaster } from "./Toaster";
