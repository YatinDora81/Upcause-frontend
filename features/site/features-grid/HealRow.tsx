"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { Button, Icon } from "@/components/kit";
import { cx } from "@/lib/cx";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { HEAL, HEAL_MS } from "./features.data";

/**
 * 22 §3.7 / 30 §4.2 — the one approvable row of card 5, "What now?".
 *
 * Client, and deliberately the smallest island on the card: rows 2 and 3 are static markup in
 * `FeaturesSection`. One click, one timer, one way — the source never reset the row.
 *
 * `.hdone` ships in the DOM from the first paint and is hidden by `.hrow .hdone{display:none}`,
 * so the approved state costs no layout work and needs no second render path.
 */
export function HealRow(): ReactElement {
  const [phase, setPhase] = useState<"idle" | "rolling" | "done">("idle");
  const reduce = useReducedMotion();
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const approve = (): void => {
    if (phase !== "idle") return;
    setPhase("rolling");
    timer.current = window.setTimeout(() => setPhase("done"), reduce ? 0 : HEAL_MS);
  };

  return (
    <div className={cx("hrow", phase === "done" && "done")} data-heal="">
      <span>
        {HEAL.rollbackBefore}
        <span className="mono">{HEAL.rollbackMono}</span>
      </span>
      <Button
        kind="btn-f"
        small
        label={phase === "idle" ? HEAL.approve : HEAL.rolling}
        disabled={phase !== "idle"}
        onClick={approve}
      />
      <span className="hdone">
        <Icon name="check" />
        {HEAL.approved}
      </span>
    </div>
  );
}
