// The review's action bar, fixed at the foot (F-018 FR-017; design-system.md 12.3): "Nothing is saved until you
// confirm", then "Review source", "Discard" and "Confirm and save". A marked item (an automatic reply and so on) offers
// "Dismiss" first. "Discard" and "Dismiss" ask before they remove anything.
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
  const discardWords = marked ? REVIEW_WORDS.dismiss : REVIEW_WORDS.discard;
  const discard = <SecondaryButton label={discardWords} onClick={() => setAsking(true)} disabled={busy} />;
  const reviewSource = <SecondaryButton label={REVIEW_WORDS.reviewSource} onClick={onReviewSource} />;
  return (
    <div className="capture-action-bar" data-testid="capture-action-bar">
      {problem !== undefined && (
        <p role="alert" className="form-error">
          <Icon name="error" />
          {problem}
        </p>
      )}
      <p className="capture-note">{REVIEW_WORDS.nothingSaved}</p>
      <div className="capture-action-buttons">
        {marked ? <>{discard}{reviewSource}</> : <>{reviewSource}{discard}</>}
        {onConfirm && <PrimaryButton label={REVIEW_WORDS.confirm} onClick={onConfirm} disabled={busy || confirmDisabled} />}
      </div>
      {asking && (
        <ModalCard labelledBy="capture-discard-question" testId="capture-discard" onClose={() => setAsking(false)}>
          <h2 id="capture-discard-question" className="section-title">{REVIEW_WORDS.discardQuestion}</h2>
          <div className="action-bar">
            <SecondaryButton label="Cancel" onClick={() => setAsking(false)} />
            <SecondaryButton label={discardWords} onClick={() => { setAsking(false); onDiscard(); }} />
          </div>
        </ModalCard>
      )}
    </div>
  );
}
