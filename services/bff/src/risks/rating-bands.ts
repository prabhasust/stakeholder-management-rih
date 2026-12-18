// F-023 T020 (FR-004, FS-RSK-01): the one place that turns a risk's likelihood and consequence into its band. The band
// comes from the cell of the risk matrix setting and from nothing else: no rating threshold and no match on a band's
// name. The shapes are those of contracts/risk-settings.schema.json.

export type ColourLevel = "green" | "amber" | "red";
export interface RatingBand { id: string; name: string; colourLevel: ColourLevel }
export interface MatrixCell { likelihood: number; consequence: number; band: string | null }
export interface RiskMatrix { bands: RatingBand[]; cells: MatrixCell[] }

export const MATRIX_SETTING_KEY = "risks.matrix";

const COLOUR_LEVELS: readonly string[] = ["green", "amber", "red"];
const BAND_ID = /^[a-z0-9-]{1,40}$/;
const MOST_BANDS = 10;
const MOST_NAME_LENGTH = 50;
const SCALE = [1, 2, 3, 4, 5];
const CELL_COUNT = SCALE.length * SCALE.length;

/** The band of one cell, or null when the cell has none or no matrix is set (the screen then says "No band set"). */
export function bandOf(matrix: RiskMatrix | null, likelihood: number, consequence: number): RatingBand | null {
  const cell = matrix?.cells.find((candidate) => candidate.likelihood === likelihood && candidate.consequence === consequence);
  return matrix?.bands.find((band) => band.id === cell?.band) ?? null;
}

const isObjectWith = (value: unknown, keys: readonly string[]): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every((key) => key in value);

const isBand = (value: unknown): value is RatingBand =>
  isObjectWith(value, ["id", "name", "colourLevel"])
  && typeof value.id === "string" && BAND_ID.test(value.id)
  && typeof value.name === "string" && value.name.length >= 1 && value.name.length <= MOST_NAME_LENGTH
  && COLOUR_LEVELS.includes(String(value.colourLevel));

function areBands(value: unknown): value is RatingBand[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MOST_BANDS || !value.every(isBand)) return false;
  return new Set(value.map((band) => band.id)).size === value.length;
}

/** The 25 cells, each likelihood and consequence once, each naming a listed band or none. */
function areCells(value: unknown, bands: readonly RatingBand[]): value is MatrixCell[] {
  if (!Array.isArray(value) || value.length !== CELL_COUNT) return false;
  const cells = value.filter((cell): cell is MatrixCell =>
    isObjectWith(cell, ["likelihood", "consequence", "band"])
    && SCALE.includes(cell.likelihood as number) && SCALE.includes(cell.consequence as number)
    && (cell.band === null || bands.some((band) => band.id === cell.band)));
  return new Set(cells.map((cell) => `${cell.likelihood}x${cell.consequence}`)).size === CELL_COUNT;
}

export type CheckedMatrix = { ok: true; matrix: RiskMatrix } | { ok: false; field: "matrix" | "bands" | "cells" };

/** A matrix as sent or stored, or the part of it that makes it `matrix_invalid`. */
export function checkedMatrix(value: unknown): CheckedMatrix {
  if (!isObjectWith(value, ["bands", "cells"])) return { ok: false, field: "matrix" };
  const { bands, cells } = value;
  if (!areBands(bands)) return { ok: false, field: "bands" };
  if (!areCells(cells, bands)) return { ok: false, field: "cells" };
  return { ok: true, matrix: { bands, cells } };
}

/** The stored setting text as a matrix. Anything unreadable is no matrix: no colour is guessed. */
export function parseStoredMatrix(text: string | undefined): RiskMatrix | null {
  try {
    const result = checkedMatrix(JSON.parse(text ?? ""));
    return result.ok ? result.matrix : null;
  } catch {
    return null;
  }
}
