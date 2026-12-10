// The one shape of a commitment confirm dialog (F-021 FR-008, FR-020, FR-030; UI-02 S-5): a heading, the dialog's own fields, what
// went wrong in plain words, then the action and Cancel. What the user typed is kept while a refusal is shown.
import { useId, useState, type ReactNode } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { CommitmentWrite } from "./commitment-client";
import { commitmentSaveMessage, type CommitmentSaveSituation, type CommitmentWriteDoor } from "./commitment-messages";
import { useCommitmentWrite } from "./useCommitmentWrite";
import "../../shared/components/primitives.css";
import "../register/register.css";
import "./commitments.css";

export interface CommitmentDialogProps {
  testId: string;
  title: string;
  /** The words on the button that makes the change. */
  confirm: string;
  door: CommitmentWriteDoor;
  situation?: CommitmentSaveSituation;
  write: () => CommitmentWrite;
  /** What the user must put right before the change is sent, in words, or undefined when there is nothing. */
  check?: () => string | undefined;
  /** The change was made: the reply of the door. */
  onDone: (reply: unknown) => void;
  onClose: () => void;
  /** Reads the screen again, after someone else changed the commitment. */
  onReload: () => void;
  children?: ReactNode;
}

export function CommitmentDialog({ testId, title, confirm, door, situation, write, check, onDone, onClose, onReload, children }: CommitmentDialogProps) {
  const headingId = useId();
  const { saving, failure, send } = useCommitmentWrite();
  const [unsent, setUnsent] = useState<string>();
  const refusal = failure === undefined ? undefined : commitmentSaveMessage(failure, door, situation);
  const problem = unsent === undefined ? refusal : { lines: [unsent], action: undefined };

  async function submit() {
    if (saving) return;
    const toPutRight = check?.();
    setUnsent(toPutRight);
    if (toPutRight !== undefined) return;
    const reply = await send(write());
    if (reply !== undefined) onDone(reply);
  }

  return (
    <ModalCard labelledBy={headingId} testId={testId} onClose={onClose}>
      <p id={headingId} className="register-panel-title commitment-dialog-title">{title}</p>
      {children}
      {problem && (
        <div role="alert" data-testid="save-problem">
          {problem.lines.map((line) => <p key={line} className="register-line">{line}</p>)}
        </div>
      )}
      <div className="register-buttons">
        {problem?.action === "reload"
          // Called with nothing: passed as the handler itself, the click event would arrive as the screen's message.
          ? <button type="button" className="button-primary" onClick={() => onReload()}>Reload</button>
          : <button type="button" className="button-primary" onClick={() => { void submit(); }} disabled={saving}>{saving ? "Saving" : confirm}</button>}
        <SecondaryButton label="Cancel" onClick={onClose} disabled={saving} />
      </div>
    </ModalCard>
  );
}
