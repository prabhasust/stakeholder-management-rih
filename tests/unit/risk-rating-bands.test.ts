// T019 (FR-004, FS-RSK-01): a risk's band and colour level come only from its cell of the risk matrix, never from a
// rating threshold or a band's name, and a matrix that cannot be trusted is refused as `matrix_invalid`.
import { describe, expect, it } from "vitest";
import { bandOf, checkedMatrix, parseStoredMatrix, type RiskMatrix } from "../../services/bff/src/risks/rating-bands";

const BANDS: RiskMatrix["bands"] = [
  { id: "low", name: "High", colourLevel: "green" },
  { id: "high", name: "Low", colourLevel: "red" },
];

/** A matrix whose bands do not follow the rating: cell 5x5 is the green band and cell 1x1 the red one. */
function matrix(): RiskMatrix {
  const cells = [1, 2, 3, 4, 5].flatMap((likelihood) => [1, 2, 3, 4, 5].map((consequence) => ({
    likelihood, consequence, band: likelihood + consequence > 5 ? "low" : "high" as string | null,
  })));
  return { bands: BANDS, cells };
}

const refusedField = (value: unknown) => {
  const result = checkedMatrix(value);
  return result.ok ? undefined : result.field;
};

describe("T019 the band of a risk (FR-004)", () => {
  it("fr_004 comes from the cell alone: the highest rating can be green and the lowest red", () => {
    expect(bandOf(matrix(), 5, 5)).toEqual({ id: "low", name: "High", colourLevel: "green" });
    expect(bandOf(matrix(), 1, 1)).toEqual({ id: "high", name: "Low", colourLevel: "red" });
  });

  it("fr_004 is null for a cell with no band and when there is no matrix", () => {
    const value = matrix();
    value.cells[0] = { likelihood: 1, consequence: 1, band: null };
    expect(bandOf(value, 1, 1)).toBeNull();
    expect(bandOf(null, 3, 3)).toBeNull();
  });
});

describe("T019 the matrix checks (FR-004)", () => {
  it("fs_rsk_01 accepts a matrix with a cell left without a band", () => {
    const value = matrix();
    value.cells[12] = { ...value.cells[12], band: null };
    expect(checkedMatrix(value)).toEqual({ ok: true, matrix: value });
  });

  it("fs_rsk_01 the largest valid matrix is stored in under 4,000 characters", () => {
    const bands = Array.from({ length: 10 }, (_, index) => ({ id: `${index}`.padEnd(40, "x"), name: "n".repeat(50), colourLevel: "green" as const }));
    const largest: RiskMatrix = { bands, cells: matrix().cells.map((cell) => ({ ...cell, band: bands[0].id })) };
    expect(checkedMatrix(largest).ok).toBe(true);
    expect(JSON.stringify(largest).length).toBeLessThan(4000);
  });

  it.each([
    ["a band without a colour level", (value: RiskMatrix) => ({ ...value, bands: [{ id: "low", name: "Low" }, value.bands[1]] }), "bands"],
    ["two bands with one id", (value: RiskMatrix) => ({ ...value, bands: [value.bands[0], value.bands[0]] }), "bands"],
    ["no bands", (value: RiskMatrix) => ({ ...value, bands: [] }), "bands"],
    ["a cell naming an unknown band", (value: RiskMatrix) => ({ ...value, cells: [{ ...value.cells[0], band: "other" }, ...value.cells.slice(1)] }), "cells"],
    ["24 cells", (value: RiskMatrix) => ({ ...value, cells: value.cells.slice(1) }), "cells"],
    ["a cell twice and one missing", (value: RiskMatrix) => ({ ...value, cells: [value.cells[1], ...value.cells.slice(1)] }), "cells"],
    ["a likelihood of 6", (value: RiskMatrix) => ({ ...value, cells: [{ ...value.cells[0], likelihood: 6 }, ...value.cells.slice(1)] }), "cells"],
    ["a property the matrix does not have", (value: RiskMatrix) => ({ ...value, note: "x" }), "matrix"],
  ])("fr_004 refuses %s, naming the field", (_case, change, field) => {
    expect(refusedField(change(matrix()))).toBe(field);
  });

  it("fr_004 a stored value that is not a valid matrix reads as no matrix, so nothing is guessed", () => {
    expect(parseStoredMatrix(JSON.stringify(matrix()))).toEqual(matrix());
    for (const stored of [undefined, "", "not json", "{}"]) expect(parseStoredMatrix(stored)).toBeNull();
  });
});
