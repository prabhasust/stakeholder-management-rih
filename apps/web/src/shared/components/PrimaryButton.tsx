// The primary button of FS §9.5 (F-013 FR-035, Story 7 scenario 1; F-050 FR-009): the one main action of a view, in the
// brand colour. A view has at most one; in development a second one on screen is reported, so the mistake is found while
// building rather than in review. The label is shown as written, in sentence case (F-051 FR-032).
import { useEffect } from "react";
import "./primitives.css";

/** What development reports when a view shows more than one primary button. */
export const PRIMARY_BUTTON_LIMIT_MESSAGE =
  "More than one PrimaryButton is on screen. A view has at most one primary button (F-013 FR-035).";

// How many primary buttons are on screen now. Module state, because the rule is about the whole view, not one component.
let primaryButtonsOnScreen = 0;

/** Counts this button while it is on screen and reports a second one in development. */
function useOnePrimaryButtonPerView(): void {
  useEffect(() => {
    primaryButtonsOnScreen += 1;
    if (import.meta.env.DEV && primaryButtonsOnScreen > 1) {
      console.error(PRIMARY_BUTTON_LIMIT_MESSAGE);
    }
    return () => {
      primaryButtonsOnScreen -= 1;
    };
  }, []);
}

interface PrimaryButtonProps {
  /** The action in sentence case, for example "Save changes". */
  label: string;
  onClick: () => void;
  /** True while the action cannot be taken, for example while a save is in flight (FR-023). */
  disabled?: boolean;
}

/** The view's one main action. */
export function PrimaryButton({ label, onClick, disabled = false }: PrimaryButtonProps) {
  useOnePrimaryButtonPerView();
  return (
    <button type="button" className="button-primary" data-button="primary" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}
