import type { ReactElement } from "react";
import { LinkButton } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { ROUTES } from "@/lib/constants/routes";

/**
 * 52 §4.3 `VIEWS.missing`, copy verbatim.
 *
 * Rendered inside the console shell by `(app)/(console)/not-found.tsx`, which is where every
 * `notFound()` from a console view lands — an unknown sub-path, or a record that is gone
 * (§3 rule 1). The action is an **anchor** styled as a button, not a `<button>`.
 */
export function MissingView(): ReactElement {
  return (
    <EmptyState
      title="Nothing lives at this address"
      description="It may have been deleted, or the link is wrong."
      action={<LinkButton href={ROUTES.monitors} label="Back to monitors" kind="btn-t" small />}
    />
  );
}
