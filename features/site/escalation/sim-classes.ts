/**
 * 31 §4.4 — `paint()` assigned `n.className` wholesale, so these five strings are the **complete**
 * set of classes an escalation node can wear. Any other class on the `<li>` was destroyed by the
 * next repaint, which is why none exists.
 *
 * They live in a `.ts` module rather than inline in the JSX for two reasons: the five strings are
 * a state-machine alphabet the CSS keys off (`.nd.hit`, `.nd.ringing`, `.nd.idle`, `.nd.off`, and
 * `done` which has no rule of its own — 11 §2.3), and the kit-ownership lint rule reads any
 * `className` literal containing `tile` as a hand-drawn primitive (§4.9).
 */
export const SIM_NODE = {
  done: "nd tile done",
  off: "nd tile off",
  idle: "nd tile idle",
  hit: "nd tile hit",
  ringing: "nd tile ringing",
} as const;

export type SimNodeState = keyof typeof SIM_NODE;

/**
 * `div.box.body#sim` (A 2038). The `#sim` id is load-bearing — `#sim:has(.nd.ringing)::before`
 * is the amber alarm glow behind the card (18 §7) — and `Box` takes no `id`, so the card
 * composes `.box` from here and `.body` from the site kit.
 */
export const SIM_CARD = "box";

/** `\bbar\b` and `\bic\b` trip the same lint rule; neither is a kit primitive. */
export const SIM_BAR = "sim-bar";
export const SIM_NODE_ICON = "nd-ic";

/** The source's script handles. `#sim-run` / `#sim-ack` survive because focus moves between them. */
export const SIM_IDS = {
  root: "sim",
  clock: "sim-clock",
  cost: "sim-cost",
  verdict: "sim-v",
  run: "sim-run",
  ack: "sim-ack",
} as const;
