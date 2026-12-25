"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactElement } from "react";
import { GOOGLE_CLIENT_ID } from "@/lib/config";
import { DIVIDER, ERRORS, GOOGLE_BUTTON } from "./strings";

/**
 * 40 §4.2 `GOOGLE_LOGO`. The source fetches the "G" from `api.iconify.design`; the page's own
 * top comment forbids that at launch and the mark has its own branding rules
 * (architecture §10.3 item 1). `""` keeps `.auth-g-i:empty{display:none}` true, so the stand-in
 * is text-only and the 10px gap stays closed until `public/brand/google.svg` is cleared.
 */
const GOOGLE_LOGO: string = "";

const GSI_SRC = "https://accounts.google.com/gsi/client";

interface GsiButtonOptions {
  readonly type: "standard";
  readonly theme: "filled_black" | "outline";
  readonly size: "large";
  readonly shape: "rectangular";
  readonly text: "continue_with";
  readonly logo_alignment: "center";
  readonly width: number;
}

interface GsiId {
  initialize(config: {
    readonly client_id: string;
    readonly callback: (response: { readonly credential?: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: GsiButtonOptions): void;
}

declare global {
  interface Window {
    readonly google?: { readonly accounts?: { readonly id?: GsiId } };
  }
}

/** 40 §4.4 `gsi`: 0 = not loaded, 1 = loading, 2 = ready. Module state, as in the source. */
type Phase = 0 | 1 | 2;

let phase: Phase = 0;
let credentialHandler: ((credential: string) => void) | null = null;
const watchers = new Set<() => void>();

const subscribe = (notify: () => void): (() => void) => {
  watchers.add(notify);
  return () => {
    watchers.delete(notify);
  };
};
const readPhase = (): Phase => phase;
const readServerPhase = (): Phase => 0;

function setPhase(next: Phase): void {
  phase = next;
  for (const notify of watchers) notify();
}

function loadGsi(): void {
  if (!GOOGLE_CLIENT_ID || phase !== 0) return;
  setPhase(1);

  const script = document.createElement("script");
  script.src = GSI_SRC;
  script.async = true;
  script.onload = () => {
    const id = window.google?.accounts?.id;
    if (!id) {
      setPhase(0);
      return;
    }
    id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        if (response.credential) credentialHandler?.(response.credential);
      },
    });
    setPhase(2);
  };
  script.onerror = () => setPhase(0);
  document.head.appendChild(script);
}

export interface GoogleButtonProps {
  /** The pane this block sits in is the visible one; Google only draws into shown hosts. */
  readonly active: boolean;
  readonly open: boolean;
  /** `tell()` on the current pane — the two "not connected" / "could not load" sentences. */
  readonly onNotice: (text: string) => void;
  readonly onCredential: (credential: string) => void;
}

/** What `AuthDialog` hands both panes; `active` is the pane's own. */
export type GoogleProps = Omit<GoogleButtonProps, "active">;

/**
 * 40 §3 / §4.14 — "Continue with Google", the real GSI host, and the "or" rule under them.
 *
 * With `GOOGLE_CLIENT_ID` empty — the shipped configuration — the script is never injected, the
 * stand-in button stays, and clicking it prints the not-connected sentence. Set the id and
 * Google's own button replaces the stand-in on load.
 *
 * `.auth-gsi` is written by `renderButton`, which is a DOM node React does not own: it gets
 * `suppressHydrationWarning` and never a child from React (§7.6).
 */
export function GoogleButton({
  active,
  open,
  onNotice,
  onCredential,
}: GoogleButtonProps): ReactElement {
  const host = useRef<HTMLDivElement>(null);
  const ready = useSyncExternalStore(subscribe, readPhase, readServerPhase) === 2;

  useEffect(() => {
    // `initialize()` happens once, so the callback it closes over has to reach the current
    // handler through module state rather than a closure.
    credentialHandler = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (open) loadGsi();
  }, [open]);

  useEffect(() => {
    const parent = host.current;
    if (!ready || !open || !active || !parent) return;
    const id = window.google?.accounts?.id;
    if (!id) return;

    // Read live, exactly as the source does. It is not re-read on a theme toggle while the
    // dialog is open, because `paintGoogle()` only ever ran on a pane change or an open.
    const dark = document.documentElement.getAttribute("data-theme") !== "light";
    parent.textContent = "";
    id.renderButton(parent, {
      type: "standard",
      theme: dark ? "filled_black" : "outline",
      size: "large",
      shape: "rectangular",
      text: "continue_with",
      logo_alignment: "center",
      width: Math.max(200, Math.min(400, Math.round(parent.clientWidth))),
    });
  }, [ready, open, active]);

  return (
    <>
      <button
        className="auth-g"
        type="button"
        hidden={ready}
        onClick={() => onNotice(GOOGLE_CLIENT_ID ? ERRORS.googleFailed : ERRORS.googleNotConnected)}
      >
        <span className="auth-g-i" aria-hidden="true">
          {GOOGLE_LOGO === "" ? null : (
            // A plain <img> over next/image, as in BrandLogo: an 18px mark with its box
            // already pinned by `.auth-g-i img`.
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" src={GOOGLE_LOGO} />
          )}
        </span>
        {GOOGLE_BUTTON}
      </button>
      <div className="auth-gsi" ref={host} hidden={!ready} suppressHydrationWarning />
      <p className="auth-or">{DIVIDER}</p>
    </>
  );
}
