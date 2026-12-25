/**
 * The account dialog (spec 40). Two entry points worth importing from outside the feature:
 * `AuthProvider`, which the `(site)` root layout wraps the page in, and `AuthAutoOpen`, which
 * `/login` renders beside it. Everything else is internal to the dialog.
 */
export {
  AuthProvider,
  AuthAutoOpen,
  useAuth,
  type AuthApi,
  type AuthProviderProps,
  type StartContext,
} from "./AuthProvider";
export { AuthDialog, type AuthDialogProps } from "./AuthDialog";
export { AuthOpeners, canShowModal, type AuthOpenersProps } from "./auth-openers";
export {
  authReducer,
  initialAuthState,
  backPane,
  sanitiseCode,
  atIndex,
  checkEmail,
  checkPassword,
  type AuthAction,
  type AuthDispatch,
  type AuthMessage,
  type AuthState,
  type FieldCheck,
  type InvalidField,
  type Pane,
  type Reason,
} from "./authReducer";
export { useResendCooldown, RESEND_SECONDS, type ResendCooldown } from "./useResendCooldown";
