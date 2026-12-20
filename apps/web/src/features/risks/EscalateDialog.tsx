// Escalating a risk to ELT or Board (F-023 FR-010, FR-014; UI-02). What the escalation did is said on the page after.
import { useState } from "react";
import type { EscalationLevel, EscalationResult, RiskRecordView } from "./risk-client";
import { escalationOutcomeWords, LEVEL_WORDS } from "./risk-messages";
import { RiskDialog } from "./RiskDialog";

const LEVELS: readonly EscalationLevel[] = ["elt", "board"];

interface EscalateDialogProps {
  risk: RiskRecordView;
  onDone: (risk: RiskRecordView, words: string) => void;
  onClose: () => void;
  onReload: () => void;
}

export function EscalateDialog({ risk, onDone, onClose, onReload }: EscalateDialogProps) {
  // The next step up is offered first: Board once the risk is with ELT.
  const [level, setLevel] = useState<EscalationLevel>(risk.escalation?.level === "elt" ? "board" : "elt");
  return (
    <RiskDialog
      testId="risk-escalate-dialog" title="Escalate this risk" confirm="Escalate" door="escalateRisk"
      write={() => ({ method: "PUT", path: `/${risk.id}/escalation`, body: { level }, ifMatch: risk.version })}
      onDone={(reply) => {
        const result = reply as EscalationResult;
        onDone(result.risk, escalationOutcomeWords(result, level));
      }}
      onClose={onClose} onReload={onReload}
    >
      <fieldset className="risk-choices">
        <legend>Escalate to</legend>
        {LEVELS.map((choice) => (
          <label key={choice}>
            <input type="radio" name="level" checked={level === choice} onChange={() => setLevel(choice)} /> {LEVEL_WORDS[choice]}
          </label>
        ))}
      </fieldset>
    </RiskDialog>
  );
}
