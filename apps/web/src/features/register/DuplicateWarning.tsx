// The duplicate warning (F-014 UI-04; FR-008, FR-009, A-04): shown when the duplicate check finds records the user may
// open that look like the one about to be saved. It names each match with a link to its page, says why it matched,
// and offers three ways on: **Cancel** (back to the form, nothing saved), **Open the existing record** (the first
// match's page) and **Save anyway** (the user decides it is a different record). It shows only what the check
// returned, which is only what the user may open.
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { InAppLink } from "../../shared/components/InAppLink";
import type { DuplicateMatch } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf } from "./register-paths";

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
  // The warning is announced as it appears (role="alert" on its heading); focus is not moved by script, so the
  // stylesheet's focus outline (:focus-visible) shows on whatever the keyboard reaches next.
  return (
    <section data-testid="duplicate-warning" aria-labelledby="duplicate-warning-heading" role="region"
      style={{ border: "1px solid var(--color-border)", padding: "var(--space-2)", display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
      <h3 id="duplicate-warning-heading" role="alert" style={{ margin: 0 }}>{REGISTER_WORDS.duplicateWarning}</h3>
      <ul style={{ margin: 0 }}>
        {matches.map((match) => (
          <li key={match.id}>
            <InAppLink path={recordPathOf(match.kind, match.id)}>{match.displayName === "" ? "Unnamed record" : match.displayName}</InAppLink>
            <span> — {REASON_WORDS[match.reason]}</span>
          </li>
        ))}
      </ul>
      <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
        <SecondaryButton label="Cancel" onClick={onCancel} disabled={saving} />
        <SecondaryButton label="Open the existing record" onClick={() => onOpenExisting(matches[0])} disabled={saving} />
        <button type="button" onClick={onSaveAnyway} disabled={saving}>{saving ? "Saving" : "Save anyway"}</button>
      </div>
    </section>
  );
}
