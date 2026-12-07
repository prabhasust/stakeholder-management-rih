// A risk's page (F-023 UI-02; FR-008, FR-022, FR-030): the title row with one main action, the header card of
// highlights, then the details and actions in the main column (design-system.md 12.1, two columns). It draws only what
// the backend sent: a masked field says "Hidden", and no trust strip is shown because a risk has no source system.
import { MaskedValue } from "../../shared/components/MaskedValue";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { TitleRow } from "../../shared/records/RecordHeader";
import { navigate } from "../../shared/shell/routing";
import { Card } from "../../shared/theme-components/Card";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { RiskRecordView } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { editRiskPathOf, RISKS_PATH } from "./risk-paths";
import { scaleWords } from "./risk-scale";
import { useRiskClient } from "./risk-session";
import { RiskHighlights } from "./RiskHighlights";
import "../register/register.css";
import "./risks.css";

/** Free text as the user may see it: the text, "None yet.", or the masked words. */
function LongText({ risk, field }: { risk: RiskRecordView; field: "description" | "actions" }) {
  if (risk.maskedFields.includes(field)) return <MaskedValue />;
  return <p className="risk-text">{risk[field] || RISK_WORDS.noneYet}</p>;
}

function categoryWords(category: RiskRecordView["category"]): string {
  if (category === null) return RISK_WORDS.noneYet;
  return category.retired ? `${category.name} (no longer in use)` : category.name;
}

function RiskContent({ risk }: { risk: RiskRecordView }) {
  const edit = risk.riskActions.mayEdit ? { label: "Edit", run: () => navigate(editRiskPathOf(risk.id)) } : undefined;
  return (
    <article data-testid="risk-page" className="register-record">
      <TitleRow listName="Risks" listPath={RISKS_PATH} name={risk.title} typeLabel="Risk" primaryAction={edit} />
      <RiskHighlights risk={risk} />
      {!risk.complete && <p role="status">{RISK_WORDS.listsCutOff}</p>}
      <div className="register-columns">
        <div className="register-column-main">
          <Card title="Details" testId="risk-details-card">
            <dl className="risk-details">
              <dt>Category</dt>
              <dd>{categoryWords(risk.category)}</dd>
              <dt>Likelihood</dt>
              <dd>{scaleWords(risk.likelihood)}</dd>
              <dt>Consequence</dt>
              <dd>{scaleWords(risk.consequence)}</dd>
              <dt>Description</dt>
              <dd><LongText risk={risk} field="description" /></dd>
            </dl>
          </Card>
          <Card title="Actions" testId="risk-actions-card">
            <LongText risk={risk} field="actions" />
          </Card>
        </div>
        <div className="register-column-side" />
      </div>
    </article>
  );
}

export function RiskRecordPage({ id }: { id: string }) {
  const client = useRiskClient();
  const { state, tryAgain } = useRegisterRead(`risk:${id}`, () => client.getRisk(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(risk) => <RiskContent risk={risk} />}</ReadStateView>;
}
