// The register's matrix view (F-023 FR-020, FR-022, NFR-002): the grid of counts under the same filters as the table,
// with a switch to the same cells as a table. A narrow screen starts with the table. Choosing a cell opens the table
// filtered to it.
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { Card } from "../../shared/theme-components/Card";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { bandToneOf, bandWordsOf } from "./band-colours";
import type { MatrixCell, RiskFilters } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { useRiskClient } from "./risk-session";
import { RiskMatrixGrid, type GridCell } from "./RiskMatrixGrid";
import { RiskMatrixTable } from "./RiskMatrixTable";

const gridCellOf = (cell: MatrixCell): GridCell => ({
  likelihood: cell.likelihood, consequence: cell.consequence, count: cell.count, bandWord: bandWordsOf(cell.band), tone: bandToneOf(cell.band),
});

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
            <Card title={`Risks (${matrix.total})`} aside={<SecondaryButton label={showTable ? "Show as a grid" : "Show as a table"} onClick={() => setAsTable(!showTable)} />}>
              {!matrix.complete && <p role="status">{RISK_WORDS.mayNotBeComplete}</p>}
              {showTable ? <RiskMatrixTable cells={cells} onChoose={onChoose} /> : <RiskMatrixGrid cells={cells} onChoose={onChoose} />}
            </Card>
          );
        }}
      </ReadStateView>
    </div>
  );
}
