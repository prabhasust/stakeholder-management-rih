// The one shape of a risk page's confirm dialogs (F-023 FR-024, FR-030; UI-02): a heading, the dialog's own fields,
// what went wrong in plain words, then the action and Cancel. What the user typed is kept while a refusal is shown.
import { useId, useState, type ReactNode } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { RiskWrite } from "./risk-client";
import { riskSaveMessage, type RiskWriteDoor, type SaveSituation } from "./risk-messages";
import { useRiskWrite } from "./useRiskWrite";
import "../../shared/components/primitives.css";
import "../register/register.css";
import "./risks.css";

export interface RiskDialogProps {
  testId: string;
  title: string;
  /** The words on the button that makes the change. */
  confirm: string;
  door: RiskWriteDoor;
  situation?: SaveSituation;
  write: () => RiskWrite;
  /** What the user must put right before the change is sent, in words, or undefined when there is nothing. */
  check?: () => string | undefined;
  /** False while a choice the change needs is still to be made. */
  ready?: boolean;
  /** The change was made: the reply of the door. */
  onDone: (reply: unknown) => void;
  onClose: () => void;
  /** Reads the page again, after someone else changed the risk. */
  onReload: () => void;
  children?: ReactNode;
}

export function RiskDialog({ testId, title, confirm, door, situation, write, check, ready = true, onDone, onClose, onReload, children }: RiskDialogProps) {
  const headingId = useId();
  const { saving, failure, send } = useRiskWrite();
  const [unsent, setUnsent] = useState<string>();
  const refusal = failure === undefined ? undefined : riskSaveMessage(failure, door, situation);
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
      <p id={headingId} className="register-panel-title risk-dialog-title">{title}</p>
      {children}
      {problem && (
        <div role="alert" data-testid="save-problem">
          {problem.lines.map((line) => <p key={line} className="register-line">{line}</p>)}
        </div>
      )}
      <div className="register-buttons">
        {problem?.action === "reload"
          // Called with nothing: passed as the handler itself, the click event would arrive as the page's message.
          ? <button type="button" className="button-primary" onClick={() => onReload()}>Reload</button>
          : <button type="button" className="button-primary" onClick={() => { void submit(); }} disabled={saving || !ready}>{saving ? "Saving" : confirm}</button>}
        <SecondaryButton label="Cancel" onClick={onClose} disabled={saving} />
      </div>
    </ModalCard>
  );
}
