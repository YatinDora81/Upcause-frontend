import type { ReactElement } from "react";
import { Button } from "@/components/kit";

export interface FormFooterProps {
  readonly submitLabel: string;
  readonly onCancel: () => void;
}

/**
 * 52 §1.17 — the `.fa` action row. The two buttons are full-height (`form()` writes them
 * inline, **without** `btn-s`, unlike `B()`), and the tertiary one is the literal "Cancel".
 */
export function FormFooter({ submitLabel, onCancel }: FormFooterProps): ReactElement {
  return (
    <div className="fa">
      <Button type="submit" kind="btn-f" label={submitLabel} />
      <Button kind="btn-t" label="Cancel" onClick={onCancel} />
    </div>
  );
}
