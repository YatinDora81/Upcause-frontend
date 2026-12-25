import type { ReactElement } from "react";
import { Icon } from "@/components/kit";

export interface SearchButtonProps {
  readonly onClick: () => void;
}

/**
 * 52 §2 — `.kbtn`. Pure markup, so it carries no `"use client"` of its own; `TopBar` is the
 * client boundary that hands it a handler.
 *
 * The `<span>` and the `<kbd>` are real separate elements because §R3 hides exactly those two
 * at ≤900px while the button shrinks to a 32px icon square (50 §3.2). `"Ctrl K"` has no plus
 * sign, and the placeholder ends in a real ellipsis character.
 */
export function SearchButton({ onClick }: SearchButtonProps): ReactElement {
  return (
    <button className="kbtn" type="button" aria-label="Search or jump to a page" onClick={onClick}>
      <Icon name="search" />
      <span>Search or jump to…</span>
      <kbd>Ctrl K</kbd>
    </button>
  );
}
