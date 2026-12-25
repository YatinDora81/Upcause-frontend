"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import { asked } from "./answer";
import { ASSISTANT_COPY as COPY } from "./assistant.copy";

export interface ComposerProps {
  readonly onSubmit: (text: string) => void;
  /**
   * Bumps once per sent message. The source re-rendered the whole DOM and then ran
   * `$("#ask-q").focus()`; a controlled input keeps its identity, so the focus call is an
   * effect keyed off the counter instead (§B.5, §D.2).
   */
  readonly sent: number;
}

/** 55 §B.4.2 — `form.row.askf[data-form=ask][novalidate]`. */
export function Composer({ onSubmit, sent }: ComposerProps): ReactElement {
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sent > 0) input.current?.focus();
  }, [sent]);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // §B.5 — `say()` returns before `render()` on an empty question, so a whitespace-only
    // box is left exactly as the person typed it.
    if (asked(value) === "") return;
    onSubmit(value);
    setValue("");
  };

  return (
    <form className="row askf" data-form="ask" noValidate onSubmit={submit}>
      <input
        ref={input}
        className="in"
        name="q"
        id="ask-q"
        placeholder={COPY.inputPlaceholder}
        aria-label={COPY.inputLabel}
        autoComplete="off"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" kind="btn-f" icon="send" label={COPY.send} />
    </form>
  );
}
