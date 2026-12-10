// How the words that belong to a button of the interaction page's action bar are laid out (F-016 UI-01, UI-04).
import type { CSSProperties } from "react";

/** A whole line of its own, below every button of the bar, so an explanation never pushes the buttons apart. */
export const UNDER_THE_BUTTONS: CSSProperties = { order: 1, flexBasis: "100%" };
