"use client";

import type { ReactElement } from "react";
import { Button } from "@/components/kit";
import { BUTTONS, ID } from "../strings";

export interface DonePaneProps {
  readonly hidden: boolean;
  /** "You are in." after a verify, "You are logged in." after a login. */
  readonly title: string;
  /** Empty after login and after Google, which is why `.auth-sub:empty{display:none}` exists. */
  readonly text: string;
  readonly onClose: () => void;
}

/**
 * 40 §3.6 — `div[data-view="done"]`. A `div`, not a form: there is nothing left to submit, and
 * there is no message paragraph, so `tell()` was a no-op on this pane.
 *
 * Unreachable while `AFTER_AUTH` is set, because `enter()` navigates instead (40 §4.2). It is
 * built anyway: clearing `NEXT_PUBLIC_AFTER_AUTH` is all it takes to reach it.
 */
export function DonePane({ hidden, title, text, onClose }: DonePaneProps): ReactElement {
  return (
    <div className="auth-v" data-view="done" hidden={hidden}>
      <div className="auth-hd">
        <h2 id={ID.hDone}>{title}</h2>
        <p className="auth-sub">{text}</p>
      </div>
      <Button label={BUTTONS.done} kind="btn-f" className="auth-go" onClick={onClose} />
    </div>
  );
}
