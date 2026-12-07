// Clearing a risk's escalation (F-023 FR-011; UI-02): a note says why, and is kept in the escalation history.
import { useId, useRef, useState } from "react";
import type { RiskRecordView } from "./risk-client";
import { tooLongWords } from "./risk-messages";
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
  const noteBox = useRef<HTMLTextAreaElement>(null);

  // The note is never cut short: a pasted one that is too long stays whole, and the user shortens it.
  function noteTooLong(): string | undefined {
    if (note.length <= NOTE_LIMIT) return undefined;
    noteBox.current?.focus();
    return tooLongWords("note", NOTE_LIMIT);
  }

  return (
    <RiskDialog
      testId="risk-clear-dialog" title="Clear this escalation" confirm="Clear escalation" door="clearRiskEscalation"
      check={noteTooLong}
      write={() => ({ method: "POST", path: `/${risk.id}/escalation/clear`, body: { note }, ifMatch: risk.version })}
      onDone={(reply) => onDone(reply as RiskRecordView)}
      onClose={onClose} onReload={onReload}
    >
      <div className="risk-field">
        <label htmlFor={noteId}>Note (why the escalation is cleared)</label>
        <textarea id={noteId} ref={noteBox} value={note} rows={4} onChange={(event) => setNote(event.target.value)} />
      </div>
    </RiskDialog>
  );
}
