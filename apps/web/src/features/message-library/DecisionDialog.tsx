// The dialog of a decision on an open version (F-022 FR-016, FR-017, FR-038, UI-04): Approve, Return (with a comment), Return to draft (with a
// reason) and Discard. Return and Return to draft take typed words, and an empty one is named in the dialog and nothing is sent. Approve sends
// the submission number the page showed, so a version submitted again is never approved unread. A refusal is shown in plain words with what to
// do next; a change the hub could not confirm is not lost, and the same key is kept when the user tries again.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { TextArea } from "../../shared/theme-components/form-fields";
import { FormProblem } from "../register/register-form-parts";
import { decisionTextProblem, type TextDecision } from "./approval-input";
import type { ReturnReceipt } from "./library-client";
import { APPROVAL_WORDS, libraryProblemMessage } from "./library-messages";
import { useLibraryClient } from "./library-session";
import type { PositionView } from "./library-types";
import { useLibraryWrite } from "./useLibraryWrite";
import "../register/register.css";

export type Decision = "approve" | "return" | "return-to-draft" | "discard";

const WORDS: Record<Decision, { heading: string; confirm: string; hint?: string; label?: string }> = {
  approve: { heading: APPROVAL_WORDS.approveHeading, confirm: APPROVAL_WORDS.approveConfirm, hint: APPROVAL_WORDS.approveHint },
  return: { heading: APPROVAL_WORDS.returnHeading, confirm: APPROVAL_WORDS.returnConfirm, label: "Comment" },
  "return-to-draft": { heading: APPROVAL_WORDS.returnToDraftHeading, confirm: APPROVAL_WORDS.returnToDraftConfirm, label: "Reason" },
  discard: { heading: APPROVAL_WORDS.discardHeading, confirm: APPROVAL_WORDS.discardConfirm, hint: APPROVAL_WORDS.discardHint },
};

const takesText = (decision: Decision): decision is TextDecision => decision === "return" || decision === "return-to-draft";

export function DecisionDialog({ position, decision, onDone, onReturnedOut, onClose }: {
  position: PositionView;
  decision: Decision;
  /** The position as it is now, after the decision. */
  onDone: (position: PositionView) => void;
  /** A return that ends the user's sight of the position: there is no page to show any more. */
  onReturnedOut: () => void;
  onClose: () => void;
}) {
  const library = useLibraryClient();
  const write = useLibraryWrite();
  const headingId = useId();
  const [text, setText] = useState("");
  const [missing, setMissing] = useState<string>();
  const draft = position.openDraft!;
  const words = WORDS[decision];

  async function confirm() {
    if (takesText(decision)) {
      const problem = decisionTextProblem(decision, text);
      setMissing(problem);
      if (problem !== undefined) return;
    }
    const change = `${decision}:${draft.id}:${draft.version}:${text.trim()}`;
    const reply = await write.send<PositionView | ReturnReceipt>(change, (key) => {
      switch (decision) {
        case "approve": return library.approveVersion(key, position.id, draft.id, draft.version, draft.submissionNumber);
        case "return": return library.returnVersion(key, position.id, draft.id, draft.version, text.trim());
        case "return-to-draft": return library.returnVersionToDraft(key, position.id, draft.id, draft.version, text.trim());
        case "discard": return library.discardVersion(key, position.id, draft.id, draft.version);
      }
    });
    if (reply === undefined) return;
    if ("returned" in reply) onReturnedOut(); else onDone(reply);
  }

  const refusal = write.problem && libraryProblemMessage(write.problem);
  return (
    <ModalCard labelledBy={headingId} testId="decision-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">{words.heading}</p>
      {words.hint !== undefined && <p className="form-hint">{words.hint}</p>}
      {words.label !== undefined && <TextArea label={words.label} required value={text} onChange={setText} error={missing} maxLength={2000} />}
      {!write.saving && refusal && <FormProblem message={refusal} />}
      <div className="register-buttons">
        {refusal?.action === "reload"
          ? <button type="button" className="button-primary" onClick={() => window.location.reload()}>Reload</button>
          : <button type="button" className="button-primary" disabled={write.saving} onClick={() => { void confirm(); }}>{write.saving ? APPROVAL_WORDS.working : words.confirm}</button>}
        <SecondaryButton label={APPROVAL_WORDS.cancel} onClick={onClose} disabled={write.saving} />
      </div>
    </ModalCard>
  );
}
