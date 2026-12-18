// The buttons of a position page and the dialogs they open (F-022 FR-015, FR-016, FR-017, UI-04). A button is drawn only for an action the
// backend's reply allows; whether the change then goes through is the backend's to judge, and a refusal is shown in plain words.
import { useState } from "react";
import { navigate } from "../../shared/shell/routing";
import { DecisionDialog, type Decision } from "./DecisionDialog";
import { APPROVAL_WORDS, libraryProblemMessage, LIBRARY_WORDS } from "./library-messages";
import { leaveLibraryNotice } from "./library-notice";
import { POSITIONS_PATH } from "./library-paths";
import { useLibraryClient } from "./library-session";
import type { PositionAction, PositionView } from "./library-types";
import { useLibraryWrite } from "./useLibraryWrite";
import { FormProblem } from "../register/register-form-parts";
import { VersionEditor } from "./VersionEditor";

type Open = { kind: "editor"; mode: "new" | "edit" } | { kind: "decision"; decision: Decision } | undefined;

const BUTTONS: ReadonlyArray<{ action: PositionAction; label: string; opens: Exclude<Open, undefined> | "submit" }> = [
  { action: "new-version", label: APPROVAL_WORDS.newVersion, opens: { kind: "editor", mode: "new" } },
  { action: "edit-draft", label: APPROVAL_WORDS.edit, opens: { kind: "editor", mode: "edit" } },
  { action: "submit", label: APPROVAL_WORDS.submit, opens: "submit" },
  { action: "approve", label: APPROVAL_WORDS.approve, opens: { kind: "decision", decision: "approve" } },
  { action: "return", label: APPROVAL_WORDS.return, opens: { kind: "decision", decision: "return" } },
  { action: "return-to-draft", label: APPROVAL_WORDS.returnToDraft, opens: { kind: "decision", decision: "return-to-draft" } },
  { action: "discard", label: APPROVAL_WORDS.discard, opens: { kind: "decision", decision: "discard" } },
];

export function PositionActions({ position, onChanged }: { position: PositionView; onChanged: (position: PositionView) => void }) {
  const library = useLibraryClient();
  const write = useLibraryWrite();
  const [open, setOpen] = useState<Open>();
  const shown = BUTTONS.filter((button) => position.allowedActions.includes(button.action));
  if (shown.length === 0) return null;

  const done = (next: PositionView) => { setOpen(undefined); onChanged(next); };
  async function submit() {
    const draft = position.openDraft!;
    const next = await write.send(`submit:${draft.id}:${draft.version}`, (key) => library.submitVersion(key, position.id, draft.id, draft.version));
    if (next !== undefined) onChanged(next);
  }
  const refusal = write.problem && libraryProblemMessage(write.problem);
  return (
    <div data-testid="position-actions">
      <div className="register-buttons">
        {shown.map((button) => (
          <button key={button.action} type="button" className="button-secondary" disabled={write.saving}
            onClick={() => { if (button.opens === "submit") void submit(); else setOpen(button.opens); }}>{button.label}</button>
        ))}
      </div>
      {!write.saving && refusal && <FormProblem message={refusal} />}
      {open?.kind === "editor" && <VersionEditor position={position} mode={open.mode} onSaved={done} onClose={() => setOpen(undefined)} />}
      {open?.kind === "decision" && (
        <DecisionDialog
          position={position} decision={open.decision} onDone={done} onClose={() => setOpen(undefined)}
          onReturnedOut={() => { leaveLibraryNotice(LIBRARY_WORDS.returnedNoLongerVisible); navigate(POSITIONS_PATH); }}
        />
      )}
    </div>
  );
}
