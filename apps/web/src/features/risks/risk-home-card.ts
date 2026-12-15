// F-023 T101 (FR-031, FR-019; UI-02): what Home's "Open risks" card draws. It asks the register's own matrix door for
// the open risks, as the signed-in user, so the counts are taken after access filtering exactly as the register's are.
// Plain TypeScript, so the system test can run it; use-open-risks-card.tsx puts it on Home.
import type { HomeRiskGrid } from "../../shared/records/home-card-registry";
import { gridCellOf } from "./band-colours";
import type { RiskClient } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { RISKS_PATH } from "./risk-paths";

export async function loadOpenRisks(client: Pick<RiskClient, "getRiskMatrix" | "getRiskSettings">): Promise<HomeRiskGrid> {
  const matrix = await client.getRiskMatrix({ status: "open" });
  const notes: string[] = matrix.complete ? [] : [RISK_WORDS.mayNotBeCompleteOnHome];
  // Cells have no band either because no matrix is set up or because the matrix leaves them out; only the settings
  // tell which, so they are read only when no cell has a band.
  const noBands = matrix.total > 0 && matrix.cells.every((cell) => cell.band === null);
  if (noBands && (await client.getRiskSettings()).matrix === null) notes.push(RISK_WORDS.matrixNotSetUp);
  return { cells: matrix.cells.map(gridCellOf), href: RISKS_PATH, notes };
}
