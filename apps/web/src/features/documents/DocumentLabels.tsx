// F-024 T053 (UI-02 Labels; FR-003, FR-023): the labels a document holds. When the label step failed the section says
// "Label not applied" with its icon, and names no label, so a name that was never applied is never shown.
// T098: a user who may update the document (the backend's `retryLabel` action) can "Try the label again". When the labels
// are applied the page is read again; when they still are not, the section says M-25 and stays as it was.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Card } from "../../shared/theme-components/Card";
import { documentPath, type DocumentPageView, type LabelRetryResult } from "./document-client";
import { documentMessage, labelStateLook } from "./document-messages";
import { useDocumentClient } from "./document-session";
import { writeProblemWords } from "./document-write-words";

/** "Try the label again": one retry through the label-retry door, and what to say when it did not help. */
function TryLabelAgain({ view, onLabelled }: { view: DocumentPageView; onLabelled: () => void }) {
  const client = useDocumentClient();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function retry() {
    setSending(true);
    setProblem(undefined);
    try {
      const result = (await client.sendWrite(crypto.randomUUID(), {
        method: "POST", path: `${documentPath(view.driveId, view.itemId)}/label-retry`, ifMatch: view.version,
      })) as LabelRetryResult;
      if (result.outcome === "labelled") onLabelled();
      else setProblem(documentMessage("label_retry_failed"));
    } catch (found) {
      setProblem(writeProblemWords(found));
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <SecondaryButton label="Try the label again" onClick={() => void retry()} disabled={sending} />
      {problem !== undefined && <p role="alert">{problem}</p>}
    </>
  );
}

/** @param onLabelled the labels are now applied: the page reads the document again */
export function DocumentLabels({ view, onLabelled }: { view: DocumentPageView; onLabelled: () => void }) {
  const { labels } = view;
  const look = labelStateLook(labels.labelState);
  return (
    <Card title="Labels" testId="document-labels">
      {labels.labelState === "not_applied" ? (
        <>
          <p>{look.icon && <Icon name={look.icon} />}{look.word}</p>
          {view.actions.retryLabel && <TryLabelAgain view={view} onLabelled={onLabelled} />}
        </>
      ) : (
        <dl className="documents-facts">
          <dt>Sensitivity label</dt>
          <dd>{labels.sensitivityLabel ?? "None"}</dd>
          <dt>Retention label</dt>
          <dd>{labels.retentionLabel ?? "None"}</dd>
        </dl>
      )}
    </Card>
  );
}
