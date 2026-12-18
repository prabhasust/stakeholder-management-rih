// "Add notes" (F-018 FR-025, FR-042; UI contract CAP-06 and CAP-13): paste or type, watch the count, add. Nothing is cut
// off: a note that is too long is said to be, and cannot be sent. A refusal is said here and the words typed are kept.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { useSave } from "../../shared/records/useSave";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { TextArea } from "../../shared/theme-components/form-fields";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { FORM_WORDS } from "../interactions/interaction-messages";
import type { CaptureClient } from "./capture-client";
import { NOTES_WORDS, refusalWords } from "./capture-messages";

const MOST_CHARACTERS = 4_000;
const HEADING_ID = "capture-add-notes";

interface AddNotesDialogProps {
  client: CaptureClient;
  onAdded: (itemId: string) => void;
  onClose: () => void;
}

const inThousands = (count: number) => count.toLocaleString("en-AU");

export function AddNotesDialog({ client, onAdded, onClose }: AddNotesDialogProps) {
  const [text, setText] = useState("");
  const { state, save } = useSave();
  const tooLong = text.length > MOST_CHARACTERS;

  const failed = state.results.find((entry) => entry.result.state === "failed")?.result;
  let failure: string | undefined;
  if (failed?.state === "failed" && !state.saving) {
    failure = refusalWords(failed.kind, failed.field, failed.detail) ?? problemMessage(failed.kind, "save").lines.join(" ");
  }
  const problem = tooLong ? NOTES_WORDS.tooLong : failure;

  async function add() {
    await save([{
      id: "notes", label: NOTES_WORDS.fieldLabel, value: text,
      send: async (idempotencyKey) => {
        const result = await client.addNotes({ idempotencyKey }, text);
        onAdded(String(result.itemId));
      },
    }]);
  }

  return (
    <ModalCard labelledBy={HEADING_ID} testId="capture-add-notes" onClose={onClose}>
      <h2 id={HEADING_ID} className="section-title">{NOTES_WORDS.title}</h2>
      <div className="capture-notes-box">
        <TextArea label={NOTES_WORDS.fieldLabel} value={text} onChange={setText} hint={FORM_WORDS.reminder} />
      </div>
      <p className="form-hint" aria-live="polite">{NOTES_WORDS.count(inThousands(text.length), inThousands(MOST_CHARACTERS))}</p>
      {problem !== undefined && (
        <p role="alert" className="form-error">
          <Icon name="error" />
          {problem}
        </p>
      )}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={onClose} />}
        primary={<PrimaryButton label={NOTES_WORDS.add} onClick={() => void add()} disabled={text.trim() === "" || tooLong || state.saving} />}
      />
    </ModalCard>
  );
}
