// The register's matrix view (F-023 FR-020, FR-022, NFR-002): the grid of counts under the same filters as the table,
// with a switch to the same cells as a table. A narrow screen starts with the table. Choosing a cell opens the table
// filtered to it.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { gridCellOf } from "./band-colours";
import type { RiskFilters } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { useRiskClient } from "./risk-session";
import { RiskMatrixGrid } from "./RiskMatrixGrid";
import { RiskMatrixTable } from "./RiskMatrixTable";

export function RiskMatrix({ filters, onChoose }: { filters: RiskFilters; onChoose: (likelihood: number, consequence: number) => void }) {
  const client = useRiskClient();
  const narrow = useNarrowScreen();
  const [asTable, setAsTable] = useState<boolean>();
  // The matrix shows every cell, so a chosen cell is not one of its filters.
  const { likelihood: _likelihood, consequence: _consequence, ...shared } = filters;
  const { state, tryAgain } = useRegisterRead(`risk-matrix:${JSON.stringify(shared)}`, () => client.getRiskMatrix(shared));
  const showTable = asTable ?? narrow;
  return (
    <div data-testid="risk-matrix-view">
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(matrix) => {
          const cells = matrix.cells.map(gridCellOf);
          return (
            // A panel in the look of Home's blocks: the count in the band with the grid or table switch, the matrix under it.
            <section className="theme-card band-card risk-matrix-panel compact-buttons flush-table" aria-label={`Risks (${matrix.total})`}>
              <div className="panel-band">
                <span className="panel-band-tile" aria-hidden="true"><Icon name="grid" /></span>
                <div className="panel-band-heading">
                  <p className="panel-band-area">Likelihood by consequence</p>
                  <h2 className="panel-band-title">Risks ({matrix.total})</h2>
                </div>
                <SecondaryButton label={showTable ? "Show as a grid" : "Show as a table"} onClick={() => setAsTable(!showTable)} />
              </div>
              <div className="risk-matrix-body">
                {!matrix.complete && <p role="status">{RISK_WORDS.mayNotBeComplete}</p>}
                {showTable ? <RiskMatrixTable cells={cells} onChoose={onChoose} /> : <RiskMatrixGrid cells={cells} onChoose={onChoose} />}
              </div>
            </section>
          );
        }}
      </ReadStateView>
    </div>
  );
}
