import type { CSSProperties, FormEventHandler, ReactElement, Ref } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";

/**
 * 20 §5.3 vs 23 §5.3 — the hero form names the field with `aria-label` and has no `<label>`;
 * the `#tonight` form ships `<label class="sr" for="url-end">` before the row. Same string.
 */
export type JoinLabelMode = "aria" | "label";

export interface JoinFieldMessage {
  readonly text: string;
  /** `.join-msg.err` paints `var(--down)`; the two error strings live in `start.copy.ts`. */
  readonly error: boolean;
}

export interface JoinFieldProps {
  readonly inputId: string;
  readonly msgId: string;
  readonly placeholder: string;
  readonly cta: string;
  readonly labelMode: JoinLabelMode;
  /** Both forms say `Website or API address`. */
  readonly label: string;
  /** `rise` on the hero copy. */
  readonly className?: string;
  /** The hero's `--i:2` stagger; pass it through `vars()`. */
  readonly style?: CSSProperties;
  /** Absent ⇒ the paragraph is empty, which is the required server output (§7.3). */
  readonly message?: JoinFieldMessage;
  readonly onSubmit?: FormEventHandler<HTMLFormElement>;
  readonly inputRef?: Ref<HTMLInputElement>;
}

/**
 * 00 §6.1 — `.join`, the URL field both start forms use.
 *
 * `noValidate` and `type="text"` are deliberate (20 §5.3): the browser would reject
 * `your-site.com` from a `type="url"` field, and every message is written into `#msg-*`
 * instead. `.join-msg` keeps `min-height:20px` in CSS so filling it never shifts the layout.
 *
 * Markup only — the submit handler, the message state and the `normaliseStartUrl` call belong
 * to `features/site/start/UrlStartForm`, which drives this through props.
 */
export function JoinField({
  inputId,
  msgId,
  placeholder,
  cta,
  labelMode,
  label,
  className,
  style,
  message,
  onSubmit,
  inputRef,
}: JoinFieldProps): ReactElement {
  return (
    <form
      className={cx("join", className)}
      style={style}
      data-start=""
      noValidate
      onSubmit={onSubmit}
    >
      {labelMode === "label" ? (
        <label className="sr" htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <div className="join-row">
        <input
          ref={inputRef}
          id={inputId}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={placeholder}
          aria-label={labelMode === "aria" ? label : undefined}
          aria-describedby={msgId}
        />
        <Button label={cta} kind="btn-f" type="submit" />
      </div>
      <p className={cx("join-msg", message?.error === true && "err")} id={msgId} role="status">
        {message === undefined ? null : message.text}
      </p>
    </form>
  );
}
