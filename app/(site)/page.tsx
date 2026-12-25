import type { ReactElement } from "react";
import { IDS } from "@/lib/a11y/ids";

/**
 * `/` — the marketing page.
 *
 * A placeholder so the route resolves and `#main` has a target: streams A–D replace this one
 * file with the real sections (§10.2). The headline is 20 §3's, verbatim, including the two
 * `<br>`s and the three `<em>`s; `.rise` and its `--i` stagger belong to the hero stream.
 *
 * Fully static by design — no `io()`, no runtime API, no `Date`. A Suspense boundary on this
 * route would mean something dynamic had leaked in (§3).
 */
export default function HomePage(): ReactElement {
  return (
    <main id={IDS.main}>
      <h1>
        {"Uptime monitoring that tells you"}
        <br />
        <em>why</em>
        {" it broke, what it "}
        <em>cost</em>
        {","}
        <br />
        {"and how to "}
        <em>fix</em>
        {" it."}
      </h1>
    </main>
  );
}
