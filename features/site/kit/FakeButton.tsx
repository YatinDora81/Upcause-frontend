import type { ReactElement, ReactNode } from "react";
import { Button } from "@/components/kit";

export interface FakeButtonProps {
  readonly label: ReactNode;
  /** The marketing page only ever draws the filled and the ghost variants. */
  readonly kind?: "btn-f" | "btn-t";
  readonly small?: boolean;
}

/**
 * 00 §6.1 — `.fake{pointer-events:none}`: a picture of a button inside a screenshot
 * (`Edit`, `Edit plan`, 23 §8.3). It renders `span.btn.fake[aria-hidden="true"]`, so it is
 * neither focusable nor announced, and it must never be promoted to a real control.
 *
 * The span itself is the shared kit's — `Button` already owns `.btn`, the kind and `.btn-s`.
 */
export function FakeButton({ label, kind = "btn-t", small = false }: FakeButtonProps): ReactElement {
  return <Button fake label={label} kind={kind} small={small} />;
}
