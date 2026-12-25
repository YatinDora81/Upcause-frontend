import type { ReactElement, ReactNode } from "react";

export interface PageHeadProps {
  readonly title: ReactNode;
  readonly sub?: ReactNode;
  readonly actions?: ReactNode;
}

/**
 * 52 §1.13 — `head(title, sub, actions)`. `.row` is emitted even with no actions (it is what
 * keeps the `<h1>` from stretching across `.ph`'s `space-between`); `.sub` only when there is
 * a sub-line.
 */
export function PageHead({ title, sub, actions }: PageHeadProps): ReactElement {
  return (
    <header className="ph">
      <div>
        <h1>{title}</h1>
        {sub === undefined ? null : <div className="sub">{sub}</div>}
      </div>
      <div className="row">{actions}</div>
    </header>
  );
}
