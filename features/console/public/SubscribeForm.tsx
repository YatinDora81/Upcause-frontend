// Client: `submitted` replaces the form in place, as `f.outerHTML = …` did (54 §12.2).
"use client";

import { useRef, useState, type FormEvent, type ReactElement } from "react";
import { Box, Button } from "@/components/kit";
import { Note } from "@/features/console/kit";
import { api } from "@/lib/api";
import { STATUS_COPY } from "./public.copy";

/** The source's input id, kept: `#sub-e` is the one control on the page that has one. */
const EMAIL_ID = "sub-e";
const ERROR_ID = "sub-e-err";

export interface SubscribeFormProps {
  readonly slug: string;
}

/**
 * 54 §12.2 item 9 — "Get updates by email".
 *
 * The answer is the same whether or not the address was already on the list: the seam's
 * `subscribe()` never says, and neither does this.
 */
export function SubscribeForm({ slug }: SubscribeFormProps): ReactElement {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (busy) return;
    const email = input.current?.value ?? "";
    setBusy(true);

    void api()
      .statusPages.subscribe(slug, email)
      .then((result) => {
        setBusy(false);
        if (result.ok) {
          setSubmitted(true);
          return;
        }
        // 52 §1.19 — `fail()` prints the message and moves focus to the control.
        setError(result.error.fields?.["email"] ?? STATUS_COPY.emailError);
        input.current?.focus();
      });
  };

  return (
    <Box as="section" className="pad">
      <h2>{STATUS_COPY.subscribeHeading}</h2>
      {submitted ? (
        <Note style={{ marginTop: 10 }}>{STATUS_COPY.subscribed}</Note>
      ) : (
        // `Row` takes no form attributes, so this one `.row` is written out (§4.9).
        <form
          className="row"
          data-form="subscribe"
          noValidate
          style={{ marginTop: 10 }}
          onSubmit={submit}
        >
          <input
            ref={input}
            className="in q"
            name="email"
            id={EMAIL_ID}
            type="email"
            placeholder={STATUS_COPY.emailPlaceholder}
            aria-label={STATUS_COPY.emailLabel}
            aria-invalid={error === "" ? undefined : true}
            aria-describedby={ERROR_ID}
            onChange={() => setError("")}
          />
          <Button type="submit" kind="btn-f" small label={STATUS_COPY.subscribe} disabled={busy} />
          {/* `.errm:empty{display:none}` — the slot is rendered truly empty, never with a space. */}
          <span className="errm" id={ERROR_ID} data-err="email" style={{ flex: "1 1 100%" }}>
            {error}
          </span>
        </form>
      )}
    </Box>
  );
}
