/**
 * The console state layer. Every module below `lib/store/` except `ui-state.ts` is
 * `client-only`, so this barrel is too: a Server Component that wants the shapes imports
 * `@/lib/store/ui-state` directly. See deviations.md 2026-12-25 §20 and §24.
 */

export { createStore, useStore, useStoreSelector, type Store } from "./createStore";
export { initialUi, type BotTurn, type ChatTurn, type UiState, type UserTurn } from "./ui-state";
export { consoleStore, type ConsoleSnapshot } from "./consoleStore";
export { useApi, useConsole, useUi } from "./useConsole";
export { can, need } from "./permissions";
export { TOAST_MS, dismiss, toast, toastStore, type Toast, type ToastTone } from "./toastStore";
export {
  ask,
  closeDlg,
  confirmDlg,
  dialogStore,
  openDlg,
  type DialogConfirmEntry,
  type DialogEntry,
  type DialogNodeEntry,
  type OpenDialogOptions,
} from "./dialogStore";
