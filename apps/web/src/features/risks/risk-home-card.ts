// F-023 T101 (FR-031, FR-019; UI-02): what Home's "Open risks" card draws. It asks the register's own matrix door for
// the open risks, as the signed-in user, so the counts are taken after access filtering exactly as the register's are.
// Loaded when Home asks for it, so the first load of the app does not carry it.
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import type { HomeRiskGrid } from "../../shared/records/home-card-registry";
import { gridCellOf } from "./band-colours";
import { createRiskClient, type RiskClient } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { RISKS_PATH } from "./risk-paths";

export async function loadOpenRisks(client: Pick<RiskClient, "getRiskMatrix" | "getRiskSettings">): Promise<HomeRiskGrid> {
  const matrix = await client.getRiskMatrix({ status: "open" });
  const notes: string[] = matrix.complete ? [] : [RISK_WORDS.mayNotBeComplete];
  // Cells have no band either because no matrix is set up or because the matrix leaves them out; only the settings
  // tell which, so they are read only when no cell has a band.
  const noBands = matrix.total > 0 && matrix.cells.every((cell) => cell.band === null);
  if (noBands && (await client.getRiskSettings()).matrix === null) notes.push(RISK_WORDS.matrixNotSetUp);
  return { cells: matrix.cells.map(gridCellOf), href: RISKS_PATH, notes };
}

export const loadOpenRisksFor = (signIn: BackendDoorOptions) => loadOpenRisks(createRiskClient(signIn));
