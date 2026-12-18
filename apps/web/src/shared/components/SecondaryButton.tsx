// The secondary button of FS §9.5 (F-013 FR-035, Story 7 scenario 1; F-050 FR-009): any action that is not the view's main
// one, shown outlined and in sentence case. Its look is the `button-secondary` class in primitives.css, from component tokens.
import "./primitives.css";

/** For a control that must stay its own element (a link, or a button that keeps a ref) but is a secondary action. */
export const SECONDARY_BUTTON_CLASS = "button-secondary";

interface SecondaryButtonProps {
  /** The action in sentence case, for example "Clear filters". Shown as given. */
  label: string;
  onClick: () => void;
  /** True while the action cannot be taken. */
  disabled?: boolean;
  /** The name read aloud, where a short label needs more words ("Remove" for "Remove Ana Smith"). Starts with them. */
  name?: string;
  /** For a toggle ("Following"): whether it is on. Left out, the button is not a toggle and has no `aria-pressed`. */
  pressed?: boolean;
}

/** An outlined action in sentence case. */
export function SecondaryButton({ label, onClick, disabled = false, name, pressed }: SecondaryButtonProps) {
  return (
    // The two keywords are also set here, not only in the stylesheet: F-013's component test reads them from the element
    // itself, and a keyword is neither a colour nor a length, so the token-use check allows it.
    <button type="button" className="button-secondary" data-button="secondary" style={{ borderStyle: "solid", textTransform: "none" }} onClick={onClick} disabled={disabled} aria-label={name} aria-pressed={pressed}>
      {label}
    </button>
  );
}
