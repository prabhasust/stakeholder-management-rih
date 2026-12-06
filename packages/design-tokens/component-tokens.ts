// Component tokens: the third tier (F-050 ADR-F050-01, FR-002; contracts/design-system-ui.md section 2).
// Each belongs to one primitive, is named `component.<primitive>.<part>[.<state>]`, and is only a reference to one
// semantic token. The theme step writes it as a custom property holding the semantic token's current value, so a
// brand override of the semantic colour reaches every component at once. A component token never names a base token.
import type { SemanticTokenName } from "./semantic-names";

export interface ComponentToken {
  /** The semantic token this component token takes its value from, in every value set. */
  ref: SemanticTokenName;
}

const to = (ref: SemanticTokenName): ComponentToken => ({ ref });

export const COMPONENT_TOKENS: Record<string, ComponentToken> = {
  // Page and card
  "component.page.background": to("color.surface.alt"),
  "component.card.background": to("color.surface"),
  "component.card.border": to("color.border"),
  "component.card.elevation": to("elevation.1"),
  "component.card.radius": to("radius.card"),
  "component.preview.elevation": to("elevation.2"),
  "component.dialog.elevation": to("elevation.3"),
  // Avatar
  "component.avatar.background": to("color.avatar.background"),
  "component.avatar.text": to("color.text"),
  // Buttons
  "component.button.primary.foreground": to("color.brand.onPrimary"),
  "component.button.primary.background": to("color.brand.primary"),
  "component.button.primary.background-dark": to("color.brand.dark"),
  "component.button.primary.case": to("button.primary.case"),
  "component.button.secondary.border": to("color.brand.primary"),
  "component.button.secondary.foreground": to("color.link"),
  // Chips and pills: a neutral border for chips, a meaning colour (with icon and word) for pills
  "component.chip.border": to("color.border"),
  "component.chip.text": to("color.text"),
  "component.chip.radius": to("radius.pill"),
  "component.chip.border.status-good": to("color.status.good"),
  "component.chip.border.status-steady": to("color.status.steady"),
  "component.chip.border.status-cooling": to("color.status.cooling"),
  "component.chip.border.status-risk": to("color.status.risk"),
  "component.chip.border.overdue": to("color.alert.overdue"),
  "component.chip.border.ai": to("color.ai"),
  // Text, links, focus
  "component.link.text": to("color.link"),
  "component.text.muted": to("color.text.muted"),
  "component.focus.ring": to("color.focus.ring"),
  "component.focus.width": to("focus.ring.width"),
  "component.focus.offset": to("focus.ring.offset"),
  // Navigation rows: text, and a tint for hover and for the current item (text on this surface is in the contrast pairs)
  "component.nav.text": to("color.text"),
  "component.nav.hover.background": to("color.surface.alt"),
  "component.nav.current.background": to("color.surface.alt"),
  // Trust strip and tabs
  "component.trust.border": to("color.border"),
  "component.tabs.indicator": to("color.brand.primary"),
  "component.tabs.border": to("color.border"),
  // Charts
  "component.chart.category.1": to("color.chart.category.1"),
  "component.chart.category.2": to("color.chart.category.2"),
  "component.chart.category.3": to("color.chart.category.3"),
  "component.chart.category.4": to("color.chart.category.4"),
  "component.chart.category.5": to("color.chart.category.5"),
  "component.chart.category.6": to("color.chart.category.6"),
  "component.chart.category.7": to("color.chart.category.7"),
  "component.chart.category.8": to("color.chart.category.8"),
  "component.chart.sequence.1": to("color.chart.sequence.1"),
  "component.chart.sequence.2": to("color.chart.sequence.2"),
  "component.chart.sequence.3": to("color.chart.sequence.3"),
  "component.chart.sequence.4": to("color.chart.sequence.4"),
  "component.chart.sequence.5": to("color.chart.sequence.5"),
  // Skeleton and motion
  "component.skeleton.background": to("color.avatar.background"),
  "component.motion.short": to("motion.duration.short"),
  "component.motion.medium": to("motion.duration.medium"),
};
