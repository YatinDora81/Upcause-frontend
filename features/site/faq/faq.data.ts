/**
 * `#faq` — "Fair questions, straight answers" (23 §4). Copy only.
 *
 * Inside `p.a` the bold lead sentence is followed by the body with **no space and no separator
 * element**: `.faq .a b` is `display:block`, so the break is the CSS's job. Do not add one.
 */

export const FAQ_COPY = {
  mark: "Questions",
  title: "Fair questions, straight answers.",
  lede: "How it decides, how sure it is, and what it is allowed to touch.",
} as const;

export interface FaqItem {
  readonly q: string;
  /** The `<b>` lead. */
  readonly lead: string;
  readonly a: string;
}

/** The first one ships `open`; the rest are closed. */
export const FAQ: readonly FaqItem[] = [
  {
    q: "How does it avoid false alarms?",
    lead: "It asks two more regions before it tells anyone.",
    a: "One failed check only makes a monitor suspect. An incident opens when a majority of healthy regions fail. A region that starts failing checks for many unrelated sites is treated as the problem and sits out of the vote.",
  },
  {
    q: "How often does it check, and from where?",
    lead: "As often as every 30 seconds, from three regions.",
    a: "Checks go out from Singapore, Frankfurt and Virginia. Each one runs from a single region, and the other two are asked the moment something fails.",
  },
  {
    q: "How sure is the “likely cause”?",
    lead: "It is the best explanation, shown with its evidence.",
    a: "That is why it says likely. Every diagnosis comes with what it is based on, so you can check it yourself in seconds.",
  },
  {
    q: "Can it change production on its own?",
    lead: "No. Built-in fixes wait for your approval.",
    a: "Restart, roll back and scale up always sit behind an approve button. Auto-fix webhooks are the one exception, and only because you set them up yourself to run your own scripts.",
  },
  {
    q: "How is the cost of downtime worked out?",
    lead: "The hourly value of the service, times the time it was down.",
    a: "You set the hourly value once per service. $12,000 an hour for 6 min 31 s is $1,303. The cost shows on the alert, on the incident and in the reports.",
  },
  {
    q: "Can it check services behind a firewall?",
    lead: "Yes, with the private agent.",
    a: "A lightweight agent runs inside your network and reports back out. The check then sits in the same list as all your others.",
  },
];

/** The exclusive-accordion group. Every `<details>` shares it; the browser does the closing. */
export const FAQ_GROUP = "faq";
