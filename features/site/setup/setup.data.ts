/**
 * `#setup` — "From a URL to your first result in three steps" (23 §3). Copy only.
 *
 * The three mini screens have three different shapes, so each step declares which one it is
 * rather than pretending they are one list. All three are `aria-hidden`: the step's own prose
 * says everything the picture does.
 */

export const SETUP_COPY = {
  mark: "Setup",
  title: "From a URL to your first result in three steps.",
  lede: "Nothing to install for public sites.",
} as const;

/** `.mu-chips .on` — the chosen interval, and all three regions. */
export interface SetupChip {
  readonly label: string;
  readonly on?: boolean;
}

export interface SetupRow {
  readonly lab: string;
  readonly text: string;
}

export type SetupScreen =
  | { readonly kind: "url"; readonly url: string; readonly ok: string }
  | { readonly kind: "chips"; readonly rows: readonly (readonly SetupChip[])[] }
  | { readonly kind: "rows"; readonly rows: readonly SetupRow[] };

export interface SetupStep {
  /** `span.num` is `aria-hidden`, so the accessible heading is the title alone. */
  readonly num: string;
  readonly title: string;
  readonly body: string;
  readonly screen: SetupScreen;
}

export const SETUP_STEPS: readonly SetupStep[] = [
  {
    num: "1",
    title: "Paste a URL",
    body: "A probe tests it straight away. If it works, that result becomes the first check. If it fails, you see the reason and can fix the address or save it anyway.",
    screen: {
      kind: "url",
      url: "https://shop.example.com",
      ok: "Tested from Singapore. 200 in 184 ms.",
    },
  },
  {
    num: "2",
    title: "Choose how often",
    body: "From every 30 seconds to every 10 minutes. Each check goes out from one of three regions, and the other two step in the moment something fails.",
    screen: {
      kind: "chips",
      rows: [
        [
          { label: "30 s" },
          { label: "1 min", on: true },
          { label: "3 min" },
          { label: "5 min" },
          { label: "10 min" },
        ],
        [
          { label: "sgp", on: true },
          { label: "fra", on: true },
          { label: "iad", on: true },
        ],
      ],
    },
  },
  {
    num: "3",
    title: "Decide who gets woken",
    body: "Alerts start with your sign-up email. Add more channels and an escalation policy when you are ready.",
    screen: {
      kind: "rows",
      rows: [
        { lab: "now", text: "Slack, push and email, on-call" },
        { lab: "5 min", text: "Phone call, next on call" },
        { lab: "10 min", text: "Phone call, the whole team" },
      ],
    },
  },
];
