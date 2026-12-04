// The shape every chip and badge shares (F-013 FR-035; FS §9.5): StatusChip, RoleChip, AiLabel's tag and
// SensitivityBadge. Only F-010's token variables are used (NFR-UX-07). The text stays in the text colour, so its
// contrast is the pair F-010's contrast report checks; the token colour marks only the border and the icon.
import type { CSSProperties } from "react";

/**
 * The style of one chip.
 * @param markColour a CSS colour from the tokens, for example "var(--color-status-risk)", for the border (the chip
 *   gives the same colour to its Icon)
 */
export function chipStyle(markColour: string): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    marginRight: "var(--space-1)",
    paddingTop: "calc(var(--space-unit) * 0.25)",
    paddingBottom: "calc(var(--space-unit) * 0.25)",
    paddingLeft: "var(--space-1)",
    paddingRight: "var(--space-1)",
    color: "var(--color-text)",
    background: "var(--color-surface)",
    borderStyle: "solid",
    borderWidth: "1px",
    borderColor: markColour,
    borderRadius: "var(--radius-card)",
  };
}
