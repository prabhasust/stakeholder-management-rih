// F-027 T042 (FR-003): the escalated risks the viewer may open, newest first, with the level, who escalated and when.
import { InAppLink } from "../../shared/components/InAppLink";
import { StatusPill } from "../../shared/components/StatusPill";
import { formatDate } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import { ListRow } from "../../shared/theme-components/ListRow";
import { AreaEmpty, type AreaEmptyProps } from "./AreaEmpty";
import type { EscalatedRiskRow } from "./reports-client";

const LEVEL_WORDS = { elt: "ELT", board: "Board" } as const;
const ESCALATOR_WORDS = { "risk-owner": "Risk owner", "se-lead": "Strategy and Engagement lead" } as const;

export function EscalatedRisksArea(props: AreaEmptyProps & { risks: readonly EscalatedRiskRow[] }) {
  return (
    <Card title="Escalated risks" icon="risk">
      {props.risks.length === 0 ? <AreaEmpty filtered={props.filtered} onClearFilters={props.onClearFilters} /> : (
        <ul className="dashboard-rows">
          {props.risks.map((risk) => (
            <li key={risk.riskId} className="dashboard-row">
              <ListRow icon="risks"
                title={<InAppLink path={`/risks/${risk.riskId}`}>{risk.title}</InAppLink>}
                secondary={`Escalated by: ${ESCALATOR_WORDS[risk.escalatingRole]} · ${formatDate(risk.escalatedOn)}`}>
                <StatusPill tone="risk" word={LEVEL_WORDS[risk.level]} />
              </ListRow>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
