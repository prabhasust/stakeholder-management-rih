// The primary button of FS §9.5 (F-013 FR-035, Story 7 scenario 1; F-050 FR-009): the one main action of a view, in the
// brand colour. A view has at most one; in development a second one on screen is reported, so the mistake is found while
// building rather than in review. Its letter case is the token `button.primary.case` (capitals by default, sentence case for
// a brand that sets "none"): the text itself carries the case, so it reads the same before the styles load and to every tool.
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

/** The token's value for the case of the label: "uppercase" unless the page's token says "none". */
function primaryCase(): "uppercase" | "none" {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--component-button-primary-case").trim();
  return value === "none" ? "none" : "uppercase";
}

interface PrimaryButtonProps {
  /** The action in sentence case, for example "Save changes". It is shown in capitals unless the token says otherwise. */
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
      {primaryCase() === "uppercase" ? label.toLocaleUpperCase("en-AU") : label}
    </button>
  );
}
