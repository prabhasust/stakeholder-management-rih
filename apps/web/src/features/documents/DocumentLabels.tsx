// F-024 T053 (UI-02 Labels; FR-003, FR-023): the labels a document holds. When the label step failed the section says
// "Label not applied" with its icon, and names no label, so a name that was never applied is never shown.
import { Icon } from "../../shared/components/Icon";
import { Card } from "../../shared/theme-components/Card";
import type { DocumentPageView } from "./document-client";
import { labelStateLook } from "./document-messages";

export function DocumentLabels({ labels }: { labels: DocumentPageView["labels"] }) {
  const look = labelStateLook(labels.labelState);
  return (
    <Card title="Labels" testId="document-labels">
      {labels.labelState === "not_applied" ? (
        <p>{look.icon && <Icon name={look.icon} />}{look.word}</p>
      ) : (
        <dl>
          <dt>Sensitivity label</dt>
          <dd>{labels.sensitivityLabel ?? "None"}</dd>
          <dt>Retention label</dt>
          <dd>{labels.retentionLabel ?? "None"}</dd>
        </dl>
      )}
    </Card>
  );
}
