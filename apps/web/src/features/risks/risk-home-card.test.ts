// F-023 T101 (FR-031, FR-004, FR-024; TS-39): how the risk matrix reply becomes Home's "Open risks" grid.
import { describe, expect, it, vi } from "vitest";
import type { MatrixCell, RiskMatrixView, RiskSettingsView } from "./risk-client";
import { loadOpenRisks } from "./risk-home-card";

const SCALE = [1, 2, 3, 4, 5];
const cellsWith = (band: MatrixCell["band"]): MatrixCell[] =>
  SCALE.flatMap((likelihood) => SCALE.map((consequence) => ({ likelihood, consequence, count: likelihood === 5 && consequence === 4 ? 2 : 0, band })));

function doorsFor(view: Partial<RiskMatrixView>, matrix: unknown = {}) {
  return {
    getRiskMatrix: vi.fn(async () => ({ cells: cellsWith({ id: "high", name: "High", colourLevel: "red" }), total: 2, complete: true, ...view })),
    getRiskSettings: vi.fn(async () => ({ matrix }) as unknown as RiskSettingsView),
  };
}

describe("the open risks grid", () => {
  it("fr_031 asks for open risks only and gives each cell its count, band words and tone, with the register's address", async () => {
    const doors = doorsFor({});
    const grid = await loadOpenRisks(doors);
    expect(doors.getRiskMatrix).toHaveBeenCalledWith({ status: "open" });
    expect(grid.cells).toHaveLength(25);
    expect(grid.cells.find((cell) => cell.likelihood === 5 && cell.consequence === 4))
      .toEqual({ likelihood: 5, consequence: 4, count: 2, bandWord: "High", tone: "risk", bandId: "high" });
    expect(grid.href).toBe("/risks");
    expect(grid.notes).toEqual([]);
    expect(doors.getRiskSettings).not.toHaveBeenCalled();
  });

  it("fr_024 says when the counts may be short, and when no matrix is set up", async () => {
    expect((await loadOpenRisks(doorsFor({ complete: false }))).notes).toEqual(["This may not show every matching risk. Open the risk register to narrow it."]);
    const grid = await loadOpenRisks(doorsFor({ cells: cellsWith(null) }, null));
    expect(grid.notes).toEqual(["The risk matrix is not set up yet. An administrator sets it."]);
    expect(grid.cells[0]).toMatchObject({ bandWord: "No band set", tone: "card" });
  });
});
