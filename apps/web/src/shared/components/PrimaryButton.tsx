// The primary button of FS §9.5 (F-013 FR-035, Story 7 scenario 1): the one main action of a view, its label in
// capitals, in the brand colour. A view has at most one; in development a second one on screen is reported, so the
// mistake is found while building rather than in review.
import { useEffect } from "react";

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
  /** The action in sentence case, for example "Save changes". It is shown in capitals. */
  label: string;
  onClick: () => void;
  /** True while the action cannot be taken, for example while a save is in flight (FR-023). */
  disabled?: boolean;
}

/** The view's one main action. */
export function PrimaryButton({ label, onClick, disabled = false }: PrimaryButtonProps) {
  useOnePrimaryButtonPerView();
  // The capitals are in the text itself, not only in the stylesheet, so the label reads the same before the styles
  // load and to every tool that reads the page. The colours come from F-010's stylesheet rule for `button`.
  return (
    <button type="button" onClick={onClick} disabled={disabled}>
      {label.toLocaleUpperCase("en-AU")}
    </button>
  );
}
