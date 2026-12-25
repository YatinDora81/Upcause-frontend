/**
 * 55 §B — every string the Assistant renders, verbatim, typographic punctuation included.
 *
 * This file is in `.prettierignore` (architecture §8.5): the curly quotes and the exact spacing
 * either side of the token count are authored bytes, not formatting.
 */

export const ASSISTANT_COPY = {
  /** §B.4.1 — `head("Assistant")`, with no lede in the switched-off state. */
  title: "Assistant",
  /** §B.4.2 — the page lede, enabled state only. */
  lede: "Ask in plain words. Reading needs no yes. Anything that would change something is shown first and runs only when you confirm.",

  offTitle: "The assistant is switched off for this team",
  offDescription: "An owner can switch it on in Settings.",
  offAction: "Open settings",

  inputLabel: "Your message",
  inputPlaceholder: "Watch shop.example.com every minute",
  send: "Send",

  confirm: "Confirm and run",
  dismiss: "Dismiss",
  reassurance: "Nothing changes until you confirm.",
  /** §B.2 — the per-call result badges: `.ok` and `.bad`. */
  done: "done",
  refused: "refused",

  /** §B.5 rule 6 — the two toasts, tones `ok` and `bad`. */
  ranOk: "Done.",
  ranBad: "The API refused a step. The plan's limits or a duplicate, most likely.",

  /** §B.4.2 — the footer, split around the token count. The 1,000,000 is hard-coded there too. */
  footerLead:
    "It acts with your own rights, and every action lands in the audit log as “via assistant”. Monitor names and incident summaries go to an outside model. ",
  footerTail: " of 1,000,000 tokens used this month.",
} as const;
