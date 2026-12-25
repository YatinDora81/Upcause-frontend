"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactElement,
  type ReactNode,
} from "react";
import { AuthOpeners, type StartContext } from "./auth-openers";
import { authReducer, initialAuthState } from "./authReducer";

/**
 * The dialog pulls in six panes, the auth client and three field components, and it starts
 * closed on every page load. Deferring it keeps that weight off the first load of a marketing
 * page most visitors read without ever logging in.
 *
 * `ssr: false` is safe here precisely because it starts closed: there is no server markup to
 * match, which is the one thing that would make a dynamic import a hydration risk (§7.1).
 */
const AuthDialog = dynamic(() => import("./AuthDialog").then((m) => m.AuthDialog), {
  ssr: false,
});

export type { StartContext };

export interface AuthApi {
  /** Every "Log in" link, and `/login` itself. */
  readonly openLogin: () => void;
  /** "Start monitoring" with a real address, carrying it along (40 §4.8). */
  readonly openSignup: (context?: StartContext) => void;
}

const AuthContext = createContext<AuthApi | null>(null);

/**
 * What `useAuth()` resolves to with no provider above it: nothing happens, which is the same
 * answer the source gives when the script has not run. It keeps `/login` renderable on its own.
 */
const NO_DIALOG: AuthApi = {
  openLogin: () => {},
  openSignup: () => {},
};

export const useAuth = (): AuthApi => useContext(AuthContext) ?? NO_DIALOG;

export interface AuthProviderProps {
  readonly children?: ReactNode;
}

/**
 * The account dialog's one mount point: the state machine, the dialog, and the two document
 * listeners that open it (architecture §6.6).
 *
 * `children` is a prop, not a subtree this component builds, so the whole marketing page stays
 * a Server Component and re-renders of the dialog's state cannot reach it. The only JavaScript
 * this adds to a visitor who never opens the dialog is the dialog itself.
 */
export function AuthProvider({ children }: AuthProviderProps): ReactElement {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  const openLogin = useCallback((): void => {
    dispatch({ type: "open", pane: "login", url: "", host: "" });
  }, []);

  const openSignup = useCallback((context?: StartContext): void => {
    dispatch({
      type: "open",
      pane: "signup",
      url: context?.url ?? "",
      host: context?.host ?? "",
    });
  }, []);

  const api = useMemo<AuthApi>(() => ({ openLogin, openSignup }), [openLogin, openSignup]);

  // Has the dialog ever been opened? `generation` only advances on close, so this latches on
  // first open and never goes back — derived, so there is no ref read or effect during render.
  // Staying mounted after a close matters: unmounting an open <dialog> skips close() and drops
  // the backdrop without the browser's own teardown.
  const everOpened = state.open || state.generation > 0;

  return (
    <AuthContext value={api}>
      {children}
      <AuthOpeners onLogin={openLogin} onStart={openSignup} />
      {everOpened ? <AuthDialog state={state} dispatch={dispatch} /> : null}
    </AuthContext>
  );
}

/**
 * `/login` — the marketing page with the dialog already on the login pane (§3, route map).
 *
 * The source has no such route: `a[href="/login"]` is a dead link its click handler swallows.
 * Next gives the href a real page, so landing on it directly — a bookmark, a new tab, a
 * cmd-click — has to arrive at the same place the click would have.
 */
export function AuthAutoOpen(): null {
  const { openLogin } = useAuth();

  useEffect(() => {
    openLogin();
  }, [openLogin]);

  return null;
}
