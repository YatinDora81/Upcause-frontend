import type { ReactElement, ReactNode } from "react";
import type { Tone } from "@/lib/constants/tone";

export interface StatProps {
  readonly label: ReactNode;
  readonly value: ReactNode;
  readonly note?: ReactNode;
  readonly tone?: Tone;
}

/**
 * 52 §1.14 — `stat(label, value, note, tone)`. `<b class="">` and the empty `<small>` are both
 * emitted unconditionally, exactly as the builder does; only `.stat b.bad` is painted.
 */
export function Stat({ label, value, note = "", tone = "" }: StatProps): ReactElement {
  return (
    <div className="stat tile">
      <span className="lab">{label}</span>
      <b className={tone}>{value}</b>
      <small>{note}</small>
    </div>
  );
}
