/**
 * The two URL start forms (20 §5.3, 23 §5.3, 31 §3).
 *
 * The validation itself and both message strings live in `lib/url.ts`, because the
 * capture-phase signup opener in `features/auth` has to agree with this form byte for byte
 * (31 §3.5) — there must never be a second copy of the regex or of the error text.
 */

/** Which of the two instances is rendering: the hero's, or `#tonight`'s at the foot. */
export type StartInstance = "top" | "end";

export interface StartInstanceSpec {
  /** `[data-go]` scrolls to and focuses `#url-top`, so the hero's id is load-bearing. */
  readonly inputId: string;
  /** The `role="status"` paragraph the input is `aria-describedby`. */
  readonly msgId: string;
  /**
   * The hero names its field with `aria-label` and ships no `<label>`; `#tonight` ships a
   * visually hidden `<label class="sr" for="url-end">`. Same string, two mechanisms — kept
   * because the end form sits under a heading where a real label reads better in a form tree.
   */
  readonly labelMode: "aria" | "label";
}

export const START_FORMS: Readonly<Record<StartInstance, StartInstanceSpec>> = {
  top: { inputId: "url-top", msgId: "msg-top", labelMode: "aria" },
  end: { inputId: "url-end", msgId: "msg-end", labelMode: "label" },
};

export const START_COPY = {
  label: "Website or API address",
  placeholder: "your-site.com",
  cta: "Start monitoring",
} as const;
