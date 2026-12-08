// The privacy notice (F-010 FR-022, NFR-PRV-06): a native modal dialog with the notice text from the profile and
// "I understand". The text is shown as text, one paragraph per block separated by a blank line (FE-20), with the word
// "Placeholder" while the client has not set it. `PrivacyNoticePanel` stands in place of the hub until it is accepted.
import type { ContentValue } from "../../../shared/config/web-settings";
import { SHELL_MESSAGES } from "../../../shared/shell/shell-messages";
import { Card } from "../../../shared/theme-components/Card";
import "../../../shared/components/primitives.css";
import { useModalDialog } from "../../../shared/components/useModalDialog";
import { PlaceholderLabel } from "./PlaceholderLabel";

interface PrivacyNoticeProps {
  open: boolean;
  content: ContentValue;
  onAccept: () => void;
  /** Closed without "I understand", for example with Escape. */
  onDismiss: () => void;
}

export function PrivacyNotice({ open, content, onAccept, onDismiss }: PrivacyNoticeProps) {
  const { dialogRef, handleClose } = useModalDialog(open, onDismiss);
  const paragraphs = content.value.split(/\n\s*\n/).filter((paragraph) => paragraph.trim() !== "");
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="privacy-notice-heading"
      className="privacy-notice"
      data-testid="privacy-notice"
      onClose={handleClose}
    >
      <h2 id="privacy-notice-heading">Privacy notice</h2>
      {content.status === "placeholder" && <PlaceholderLabel />}
      {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      <button type="button" className="button-primary" data-testid="privacy-notice-accept" onClick={onAccept}>
        {SHELL_MESSAGES.privacyNotice.actions[0]}
      </button>
    </dialog>
  );
}

/** Shown in place of the hub while the notice has not been accepted: one sentence and one action that reopens it. */
export function PrivacyNoticePanel({ onReopen }: { onReopen: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="shell-page-area privacy-notice-panel lone-card" data-testid="privacy-notice-panel">
      <Card>
        <p>{SHELL_MESSAGES.privacyNoticePanel.text}</p>
        <button type="button" onClick={onReopen}>{SHELL_MESSAGES.privacyNoticePanel.actions[0]}</button>
      </Card>
    </main>
  );
}
