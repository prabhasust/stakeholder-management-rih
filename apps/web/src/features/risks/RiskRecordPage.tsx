// A risk's page (F-023 UI-02; FR-008, FR-022, FR-030): the back link, the header card of highlights with one main
// action, then two columns of cards (design-system.md 12.1). It draws only what the backend sent: a masked field says "Hidden", and no trust strip is shown because a risk has no source system.
import { useCallback, useState } from "react";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { RecordActions, TitleRow } from "../../shared/records/RecordHeader";
import { navigate } from "../../shared/shell/routing";
import { Card } from "../../shared/theme-components/Card";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { RiskRecordView } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { editRiskPathOf, RISKS_PATH } from "./risk-paths";
import { scaleWords } from "./risk-scale";
import { useRiskClient } from "./risk-session";
import { ClearEscalationDialog } from "./ClearEscalationDialog";
import { EscalateDialog } from "./EscalateDialog";
import { EscalationHistory } from "./EscalationHistory";
import { RiskPeople } from "./RiskPeople";
import { RiskRelated } from "./RiskRelated";
import { RiskActionDialog, type RiskAction } from "./RiskActionDialogs";
import { RiskHighlights } from "./RiskHighlights";
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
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

type OpenDialog = "escalate" | "clear" | RiskAction;

/**
 * What the user may do, most urgent first: Escalate, or Clear escalation when it is escalated, else Edit. The first is
 * the page's one main action and the rest sit under "More actions". The backend says which are allowed.
 */
function actionsOf(risk: RiskRecordView, open: (dialog: OpenDialog) => void) {
  const may = risk.riskActions;
  const offered = (allowed: boolean, label: string, dialog: OpenDialog) => (allowed ? [{ label, run: () => open(dialog) }] : []);
  return [
    ...offered(may.mayClear, "Clear escalation", "clear"),
    ...offered(may.mayEscalate, "Escalate", "escalate"),
    ...(may.mayEdit ? [{ label: "Edit", run: () => navigate(editRiskPathOf(risk.id)) }] : []),
    ...offered(may.mayChangeOwner, "Change owner", "owner"),
    // An escalated risk still offers Close to someone who may change it, so choosing it says what to do first (FR-006).
    ...offered(may.mayClose || (may.mayEdit && risk.escalation !== null), "Close risk", "close"),
    ...offered(may.mayArchive, "Archive", "archive"),
  ];
}

interface RiskContentProps {
  risk: RiskRecordView;
  /** What the last change did, said on the page. */
  outcome: string | undefined;
  onSaved: (risk: RiskRecordView, words?: string) => void;
  onReload: (words?: string) => void;
}

function RiskContent({ risk, outcome, onSaved, onReload }: RiskContentProps) {
  const [dialog, setDialog] = useState<OpenDialog | undefined>(undefined);
  const [primary, ...more] = actionsOf(risk, setDialog);
  const close = useCallback(() => setDialog(undefined), []);
  const done = (saved: RiskRecordView, words?: string) => {
    close();
    onSaved(saved, words);
  };
  const reload = (words?: string) => {
    close();
    onReload(words);
  };
  const shared = { risk, onClose: close, onReload: reload };
  return (
    <article data-testid="risk-page" className="register-record risk-record band-cards page-home-look">
      <TitleRow listName="Risks" listPath={RISKS_PATH} name={risk.title} typeLabel="Risk" />
      {outcome !== undefined && <p role="status" data-testid="risk-outcome">{outcome}</p>}
      {dialog === "escalate" && <EscalateDialog {...shared} onDone={done} />}
      {dialog === "clear" && <ClearEscalationDialog {...shared} onDone={done} />}
      {(dialog === "owner" || dialog === "close" || dialog === "archive") && <RiskActionDialog {...shared} action={dialog} onDone={done} />}
      <RiskHighlights risk={risk} actions={<RecordActions primaryAction={primary} moreActions={more} />} />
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
          <RiskPeople risk={risk} onSaved={onSaved} onReload={onReload} />
        </div>
        <div className="register-column-side">
          <RiskRelated table="issue" risk={risk} onSaved={onSaved} onReload={onReload} />
          <RiskRelated table="interaction" risk={risk} onSaved={onSaved} onReload={onReload} />
          <EscalationHistory risk={risk} />
        </div>
      </div>
      {/* F-024 (CR-F024-04 B): the Documents tab, below the related lists. */}
      {recordPageSlotsOf("risk").documentsTab?.(risk)}
    </article>
  );
}

export function RiskRecordPage({ id }: { id: string }) {
  const client = useRiskClient();
  const { state, tryAgain } = useRegisterRead(`risk:${id}`, () => client.getRisk(id));
  // A change answers with the page as it now stands, which is shown without reading again.
  const [saved, setSaved] = useState<RiskRecordView | undefined>(undefined);
  const [outcome, setOutcome] = useState<string | undefined>(undefined);
  const onSaved = (risk: RiskRecordView, words?: string) => {
    setSaved(risk);
    setOutcome(words);
  };
  const onReload = (words?: string) => {
    setSaved(undefined);
    setOutcome(words);
    tryAgain();
  };
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <ReadStateView state={state} tryAgain={tryAgain}>
      {(read) => <RiskContent risk={saved?.id === id ? saved : read} outcome={outcome} onSaved={onSaved} onReload={onReload} />}
    </ReadStateView>
  );
}
