// F-023 T040 (FR-004, FR-022; UI-03): the one place that turns a band into how it looks. The tone names are the design
// tokens' (color.status.good, .cooling, .risk); a cell or chip with no band takes the plain card surface.
import type { HomeRiskCell, RiskTone } from "../../shared/records/home-card-registry";
import { RISK_WORDS } from "./risk-messages";
import type { components } from "./risk-types";

export type RatingBand = components["schemas"]["RatingBand"];
export type BandTone = RiskTone;

const TONES = { green: "good", amber: "cooling", red: "risk" } as const;

export function bandToneOf(band: RatingBand): BandTone {
  return band === null ? "card" : TONES[band.colourLevel];
}

export function bandWordsOf(band: RatingBand): string {
  return band === null ? RISK_WORDS.noBand : band.name;
}

/** A cell of the matrix door's reply as the register's matrix and Home's card draw it. */
export const gridCellOf = (cell: components["schemas"]["MatrixCell"]): HomeRiskCell => ({
  likelihood: cell.likelihood, consequence: cell.consequence, count: cell.count, bandWord: bandWordsOf(cell.band), tone: bandToneOf(cell.band),
  ...(cell.band === null ? {} : { bandId: cell.band.id }),
});
