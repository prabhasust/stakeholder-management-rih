// Cancelling a commitment (F-021 FR-008; UI-02 S-6; M-06): the reason is kept as the closure note, and nothing is sent without it.
import { useId, useRef, useState } from "react";
import { COMMITMENT_WORDS, tooLongWords } from "./commitment-messages";
import { CommitmentDialog } from "./CommitmentDialog";

/** The contract's limit on a closure note. */
const NOTE_LIMIT = 4000;

interface CancelDialogProps {
  commitment: { id: string; version: string };
  onDone: (reply: unknown) => void;
  onClose: () => void;
  onReload: () => void;
}

export function CancelDialog({ commitment, onDone, onClose, onReload }: CancelDialogProps) {
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const reasonBox = useRef<HTMLTextAreaElement>(null);

  // The reason is never cut short: a pasted one that is too long stays whole, and the user shortens it.
  function reasonProblem(): string | undefined {
    const problem = reason.trim() === "" ? COMMITMENT_WORDS.cancelReasonRequired : reason.length > NOTE_LIMIT ? tooLongWords("closureNote", NOTE_LIMIT) : undefined;
    if (problem !== undefined) reasonBox.current?.focus();
    return problem;
  }

  return (
    <CommitmentDialog
      testId="commitment-cancel-dialog" title="Cancel this commitment" confirm="Cancel commitment" door="changeCommitmentStatus" situation={{ toStatus: "cancelled" }}
      check={reasonProblem}
      write={() => ({ method: "PUT", path: `/${commitment.id}/status`, body: { status: "cancelled", closureNote: reason }, ifMatch: commitment.version })}
      onDone={onDone} onClose={onClose} onReload={onReload}
    >
      <div className="commitment-field">
        <label htmlFor={reasonId}>Reason for cancelling</label>
        <textarea id={reasonId} ref={reasonBox} value={reason} rows={4} onChange={(event) => setReason(event.target.value)} />
      </div>
    </CommitmentDialog>
  );
}
