// F-027 T042 (FR-007, FR-025): what every area says about a figure: the name its button is read as, and the total.
import type { Figure } from "./reports-client";

/** What an area counts, in the singular; each takes an "s". */
export type Noun = "stakeholder" | "interaction" | "commitment" | "risk";

/** "Overdue, 7 commitments, open the rows". */
export function selectName({ label, count }: Figure, noun: Noun): string {
  return `${label}, ${count} ${noun}${count === 1 ? "" : "s"}, open the rows`;
}

export const totalOf = (figures: readonly Figure[]): number => figures.reduce((total, figure) => total + figure.count, 0);

/** Opens the rows behind a figure. */
export type OpenFigure = (figure: Figure) => void;
