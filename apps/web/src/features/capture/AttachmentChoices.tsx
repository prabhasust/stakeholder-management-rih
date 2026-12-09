// "Attachments to keep" (F-018 FR-022): a tick box for each file that can be stored, and for each that cannot, why.
import { FormSection } from "../../shared/theme-components/FormSection";
import type { ProposedAttachment } from "./capture-client";
import { NOT_SAVED_REASONS, REVIEW_WORDS } from "./capture-messages";

interface AttachmentChoicesProps {
  files: readonly ProposedAttachment[];
  isKept: (file: ProposedAttachment) => boolean;
  onKeep: (file: ProposedAttachment, keep: boolean) => void;
  /** Files the item left out while the original has not opened. */
  notListed: number;
}

export function AttachmentChoices({ files, isKept, onKeep, notListed }: AttachmentChoicesProps) {
  if (files.length === 0 && notListed === 0) return null;
  return (
    <FormSection title={REVIEW_WORDS.attachmentsTitle}>
      <ul className="capture-choices">
        {files.map((file) => (
          <li key={file.attachmentKey}>
            {file.storable ? (
              <label>
                <input type="checkbox" checked={isKept(file)} onChange={(event) => onKeep(file, event.target.checked)} />
                {file.name}
              </label>
            ) : (
              <span>
                {file.name}
                <span className="capture-note">{REVIEW_WORDS.notSavedBecause(NOT_SAVED_REASONS[file.notSavedReason ?? ""] ?? "")}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      {notListed > 0 && <p role="status">{REVIEW_WORDS.filesNotListed(notListed)}</p>}
    </FormSection>
  );
}
