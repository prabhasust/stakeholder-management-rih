// Clearing a risk's escalation (F-023 FR-011; UI-02): a note says why, and is kept in the escalation history.
import { useId, useState } from "react";
import type { RiskRecordView } from "./risk-client";
import { RiskDialog } from "./RiskDialog";

/** The contract's limit on a clearing note. */
const NOTE_LIMIT = 2000;

interface ClearEscalationDialogProps {
  risk: RiskRecordView;
  onDone: (risk: RiskRecordView) => void;
  onClose: () => void;
  onReload: () => void;
}

export function ClearEscalationDialog({ risk, onDone, onClose, onReload }: ClearEscalationDialogProps) {
  const [note, setNote] = useState("");
  const noteId = useId();
  return (
    <RiskDialog
      testId="risk-clear-dialog" title="Clear this escalation" confirm="Clear escalation" door="clearRiskEscalation"
      write={() => ({ method: "POST", path: `/${risk.id}/escalation/clear`, body: { note }, ifMatch: risk.version })}
      onDone={(reply) => onDone(reply as RiskRecordView)}
      onClose={onClose} onReload={onReload}
    >
      <div className="risk-field">
        <label htmlFor={noteId}>Note (why the escalation is cleared)</label>
        <textarea id={noteId} value={note} maxLength={NOTE_LIMIT} rows={4} onChange={(event) => setNote(event.target.value)} />
      </div>
    </RiskDialog>
  );
}
