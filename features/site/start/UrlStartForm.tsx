"use client";

import { useRef, useState, type CSSProperties, type FormEvent, type ReactElement } from "react";
import { JoinField, type JoinFieldMessage } from "@/features/site/kit";
import { SIGNUP_URL } from "@/lib/config";
import { NOT_AN_ADDRESS, NOT_CONNECTED, normaliseStartUrl, withStartUrl } from "@/lib/url";
import { START_COPY, START_FORMS, type StartInstance } from "./start.copy";

export interface UrlStartFormProps {
  /** `"top"` is the hero's form, `"end"` the one in `#tonight`. They differ only in their ids. */
  readonly instance: StartInstance;
  /** `rise` on the hero copy. */
  readonly className?: string;
  /** The hero's `--i:2` stagger. */
  readonly style?: CSSProperties;
}

/**
 * 31 §3 — `form[data-start]`. Client because the whole contract is a submit handler.
 *
 * The input is **uncontrolled**: the source reads `input.value` on submit, and a controlled
 * field would re-render the form on every keystroke of the one interactive element on an
 * otherwise static page. The message is the only state, and it starts `undefined` so the
 * server renders `#msg-top` / `#msg-end` genuinely empty (§7.3).
 *
 * Two exits, and the asymmetry between them is the source's (31 §3.3 steps 5–6): a bad address
 * prints the error **and pulls focus back to the field**; a good address with no `SIGNUP_URL`
 * prints the not-connected notice and leaves focus alone. There is no success message — success
 * is a full-document navigation, deliberately `window.location` rather than the router, because
 * the sign-up page may not be this app.
 *
 * When `features/auth` is mounted its capture-phase `submit` listener pre-empts this handler
 * for valid addresses and opens the dialog instead; invalid ones fall through to here so the
 * inline error still shows (31 §3.5).
 */
export function UrlStartForm({ instance, className, style }: UrlStartFormProps): ReactElement {
  const spec = START_FORMS[instance];
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<JoinFieldMessage | undefined>(undefined);

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const input = inputRef.current;
    const target = normaliseStartUrl(input?.value ?? "");

    if (!target.ok) {
      setMessage({ text: NOT_AN_ADDRESS, error: true });
      input?.focus();
      return;
    }
    if (!SIGNUP_URL) {
      setMessage({ text: NOT_CONNECTED, error: true });
      return;
    }
    window.location.href = withStartUrl(SIGNUP_URL, target.url);
  };

  return (
    <JoinField
      inputId={spec.inputId}
      msgId={spec.msgId}
      placeholder={START_COPY.placeholder}
      cta={START_COPY.cta}
      labelMode={spec.labelMode}
      label={START_COPY.label}
      className={className}
      style={style}
      message={message}
      onSubmit={onSubmit}
      inputRef={inputRef}
    />
  );
}
