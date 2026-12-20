// The review's action bar, fixed at the foot (F-018 FR-017; design-system.md 12.3): "Nothing is saved until you
// confirm", then "Review source", "Discard" and "Confirm and save". On a marked item (an automatic reply and so on)
// "Discard" comes first and is the main button (UI contract section 3, CAP-16 and CAP-17). It asks before it removes.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { REVIEW_WORDS } from "./capture-messages";

interface ReviewActionBarProps {
  marked: boolean;
  /** Absent when this item cannot be confirmed: the button is then not shown. */
  onConfirm?: () => void;
  confirmDisabled: boolean;
  onDiscard: () => void;
  onReviewSource: () => void;
  busy: boolean;
  /** Why the last confirm or discard did not happen. */
  problem?: string;
}

export function ReviewActionBar({ marked, onConfirm, confirmDisabled, onDiscard, onReviewSource, busy, problem }: ReviewActionBarProps) {
  const [asking, setAsking] = useState(false);
  // A marked item is most likely not worth saving, so discarding takes the main button and confirming steps back.
  const DiscardButton = marked ? PrimaryButton : SecondaryButton;
  const ConfirmButton = marked ? SecondaryButton : PrimaryButton;
  const discard = <DiscardButton label={REVIEW_WORDS.discard} onClick={() => setAsking(true)} disabled={busy} />;
  const reviewSource = <SecondaryButton label={REVIEW_WORDS.reviewSource} onClick={onReviewSource} />;
  return (
    <div className="capture-action-bar" data-testid="capture-action-bar">
      {problem !== undefined && (
        <p role="alert" className="form-error">
          <Icon name="error" />
          {problem}
        </p>
      )}
      {onConfirm && <p className="capture-note capture-action-note"><Icon name="lock" />{REVIEW_WORDS.nothingSaved}</p>}
      <div className="capture-action-buttons">
        {marked ? <>{discard}{reviewSource}</> : <>{reviewSource}{discard}</>}
        {onConfirm && <ConfirmButton label={REVIEW_WORDS.confirm} onClick={onConfirm} disabled={busy || confirmDisabled} />}
      </div>
      {asking && (
        <ModalCard labelledBy="capture-discard-question" testId="capture-discard" onClose={() => setAsking(false)}>
          <h2 id="capture-discard-question" className="section-title">{REVIEW_WORDS.discardQuestion}</h2>
          <div className="action-bar">
            <SecondaryButton label="Cancel" onClick={() => setAsking(false)} />
            <SecondaryButton label={REVIEW_WORDS.discard} onClick={() => { setAsking(false); onDiscard(); }} />
          </div>
        </ModalCard>
      )}
    </div>
  );
}
