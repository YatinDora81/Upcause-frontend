/**
 * `#never` — "Six things it never does" (23 §2). Copy only; the section ships no JavaScript.
 *
 * Every rule ends with what you get instead, and the six `.tag`s here are the page's only
 * untoned ones: no `ok`/`warn`/`bad` modifier and no dot inside.
 */

export const NEVER_COPY = {
  mark: "Ground rules",
  title: "Six things it never does. So you can believe it at 3 a.m.",
  lede: "A monitor is only useful if you trust it. These rules are part of how checks are scheduled, judged and sent.",
} as const;

/** `ul.rules.box.body` — `Box` takes no `as`-plus-`body` pairing, so `.box` composes here. */
export const RULES_LIST = "rules box";

export interface Rule {
  readonly title: string;
  readonly body: string;
  /** `.then` is text, then the pill. The trailing space is the source's. */
  readonly lead: string;
  readonly tag: string;
}

export const RULES: readonly Rule[] = [
  {
    title: "Show you a stale green",
    body: "If results stop arriving for three check intervals, the status changes to “No data.” An old green never stays on the screen.",
    lead: "You see ",
    tag: "No data",
  },
  {
    title: "Page you about something that is over",
    body: "Each notification re-reads the incident just before it is sent and skips itself if it has resolved.",
    lead: "The page is ",
    tag: "Skipped, already resolved",
  },
  {
    title: "Raise an alarm for a monitor that never worked",
    body: "A new address is tested before it is saved. Nobody is paged for a monitor that has never been up.",
    lead: "Every monitor is ",
    tag: "Tested before it is saved",
  },
  {
    title: "Count our gaps as your downtime",
    body: "If we miss a check, your chart shows a gap, not an outage. Your uptime number counts only what was measured.",
    lead: "Your chart shows ",
    tag: "A gap, not an outage",
  },
  {
    title: "Flood your servers with catch-up checks",
    body: "After any interruption on our side, checking resumes from now. Missed checks are never replayed all at once.",
    lead: "Checking ",
    tag: "Resumes from now",
  },
  {
    title: "Stay quiet when it is the one that broke",
    body: "A separate watchdog on a different cloud, with its own way of alerting, raises the alarm if results stop arriving.",
    lead: "Watched by ",
    tag: "A second cloud",
  },
];
