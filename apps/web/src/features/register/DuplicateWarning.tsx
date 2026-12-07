// The duplicate warning (F-014 UI-04; FR-008, FR-009, A-04): shown when the duplicate check finds records the user may
// open that look like the one about to be saved. It names each match with a link to its page, says why it matched,
// and offers three ways on: **Cancel** (back to the form, nothing saved), **Open the existing record** (the first
// match's page) and **Save anyway** (the user decides it is a different record). It shows only what the check
// returned, which is only what the user may open.
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { InAppLink } from "../../shared/components/InAppLink";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { DuplicateMatch } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf } from "./register-paths";
import "../../shared/components/primitives.css";
import "./register.css";

/** Why a record matched, in words. */
const REASON_WORDS: Record<DuplicateMatch["reason"], string> = {
  "same-work-email": "Same work email",
  "same-name-and-organisation": "Same name in the same organisation",
  "same-organisation-name": "Same name",
};

export interface DuplicateWarningProps {
  matches: readonly DuplicateMatch[];
  onCancel: () => void;
  onOpenExisting: (match: DuplicateMatch) => void;
  onSaveAnyway: () => void;
  saving: boolean;
}

export function DuplicateWarning({ matches, onCancel, onOpenExisting, onSaveAnyway, saving }: DuplicateWarningProps) {
  // The warning is announced as it appears (role="alert" on its heading). Escape is Cancel (F-051 FR-056).
  return (
    <ModalCard labelledBy="duplicate-warning-heading" testId="duplicate-warning" onClose={onCancel}>
      <h3 id="duplicate-warning-heading" role="alert" className="register-panel-title">{REGISTER_WORDS.duplicateWarning}</h3>
      <ul className="register-panel-title">
        {matches.map((match) => (
          <li key={match.id}>
            <InAppLink path={recordPathOf(match.kind, match.id)} previewOf={{ kind: match.kind, id: match.id }}>{match.displayName === "" ? "Unnamed record" : match.displayName}</InAppLink>
            <span> — {REASON_WORDS[match.reason]}</span>
          </li>
        ))}
      </ul>
      <div className="register-buttons">
        <SecondaryButton label="Cancel" onClick={onCancel} disabled={saving} />
        <SecondaryButton label="Open the existing record" onClick={() => onOpenExisting(matches[0])} disabled={saving} />
        <button type="button" onClick={onSaveAnyway} disabled={saving}>{saving ? "Saving" : "Save anyway"}</button>
      </div>
    </ModalCard>
  );
}
