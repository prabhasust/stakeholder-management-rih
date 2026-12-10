// F-024 T093 (UI-07; FR-019, BRU-010): soft delete (S&E Lead) or archive (Data Steward), asked first. Neither deletes
// anything: the document keeps its links, labels and history, and the file stays in the document store. The backend
// decides again who may remove; a refusal is shown in the dialog, which stays open.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { SectionTitle } from "../../shared/theme-components/SectionTitle";
import { FormProblem } from "../register/register-form-parts";
import { documentPath, type DocumentPageView } from "./document-client";
import { useDocumentClient } from "./document-session";
import { writeProblemWords } from "./document-write-words";

/** The removal kinds of the contract (RemovalRequest), and the words of the button that asks for each. */
export type RemovalKind = "soft-deleted" | "archived";
export const REMOVAL_ACTION_WORDS: Readonly<Record<RemovalKind, string>> = { "soft-deleted": "Soft delete", archived: "Archive" };

const KEEPS_WORDS = "This keeps the document's links, labels and history. The file stays in the document store.";

/**
 * @param kind which removal the user asked for; the page offers only the one their role may make
 * @param onDone the document was removed: the page reads it again
 */
export function RemovalDialog({ view, kind, onDone, onClose }: {
  view: DocumentPageView; kind: RemovalKind; onDone: () => void; onClose: () => void;
}) {
  const client = useDocumentClient();
  const headingId = useId();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const action = REMOVAL_ACTION_WORDS[kind];

  async function remove() {
    setSending(true);
    setProblem(undefined);
    try {
      await client.sendWrite(crypto.randomUUID(), { method: "POST", path: `${documentPath(view.driveId, view.itemId)}/removal`, body: { kind }, ifMatch: view.version });
      onDone();
    } catch (found) {
      setProblem(writeProblemWords(found));
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="removal-dialog" onClose={onClose}>
      <SectionTitle id={headingId} title={`${action} this document?`} />
      <p>{KEEPS_WORDS}</p>
      {problem !== undefined && <FormProblem message={{ lines: [problem] }} />}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={onClose} disabled={sending} />}
        primary={<button type="button" className="button-primary" onClick={() => void remove()} disabled={sending}>{action}</button>}
      />
    </ModalCard>
  );
}
