// The secondary button of FS §9.5 (F-013 FR-035, Story 7 scenario 1): any action that is not the view's main one,
// shown outlined and in sentence case. F-010's stylesheet gives every `button` the brand fill and capitals, so this
// button sets its own outline and case.
import type { CSSProperties } from "react";

/** Also for a control that must stay its own element (a link, or a button that keeps a ref) but is a secondary action. */
export const SECONDARY_BUTTON_STYLE: CSSProperties = {
  color: "var(--color-brand-primary)",
  background: "var(--color-surface)",
  borderStyle: "solid",
  borderWidth: "1px",
  borderColor: "var(--color-brand-primary)",
  textTransform: "none",
};

interface SecondaryButtonProps {
  /** The action in sentence case, for example "Clear filters". Shown as given. */
  label: string;
  onClick: () => void;
  /** True while the action cannot be taken. */
  disabled?: boolean;
}

/** An outlined action in sentence case. */
export function SecondaryButton({ label, onClick, disabled = false }: SecondaryButtonProps) {
  return (
    <button type="button" style={SECONDARY_BUTTON_STYLE} onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}
