// Marking a commitment Done (F-021 FR-008; UI-02 S-5; M-05): the closure note says what was done and nothing is sent without it.
// The board's "Move to… Done" opens this first; the commitment page's "Mark as done" uses it too (T074).
import { useId, useRef, useState } from "react";
import { COMMITMENT_WORDS, tooLongWords } from "./commitment-messages";
import { CommitmentDialog } from "./CommitmentDialog";

/** The contract's limit on a closure note. */
const NOTE_LIMIT = 4000;

interface CloseDialogProps {
  commitment: { id: string; version: string };
  onDone: (reply: unknown) => void;
  onClose: () => void;
  onReload: () => void;
}

export function CloseDialog({ commitment, onDone, onClose, onReload }: CloseDialogProps) {
  const [note, setNote] = useState("");
  const noteId = useId();
  const noteBox = useRef<HTMLTextAreaElement>(null);

  // The note is never cut short: a pasted one that is too long stays whole, and the user shortens it.
  function noteProblem(): string | undefined {
    const problem = note.trim() === "" ? COMMITMENT_WORDS.closureNoteRequired : note.length > NOTE_LIMIT ? tooLongWords("closureNote", NOTE_LIMIT) : undefined;
    if (problem !== undefined) noteBox.current?.focus();
    return problem;
  }

  return (
    <CommitmentDialog
      testId="commitment-close-dialog" title="Mark as done" confirm="Mark as done" door="changeCommitmentStatus" situation={{ toStatus: "done" }}
      check={noteProblem}
      write={() => ({ method: "PUT", path: `/${commitment.id}/status`, body: { status: "done", closureNote: note }, ifMatch: commitment.version })}
      onDone={onDone} onClose={onClose} onReload={onReload}
    >
      <div className="commitment-field">
        <label htmlFor={noteId}>Closure note (what was done)</label>
        <textarea id={noteId} ref={noteBox} value={note} rows={4} onChange={(event) => setNote(event.target.value)} />
      </div>
    </CommitmentDialog>
  );
}
