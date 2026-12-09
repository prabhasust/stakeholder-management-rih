// The names of the semantic tokens, in a file of their own so that tokens.ts (values) and component-tokens.ts (references
// to a semantic name) can both read them without importing each other. tokens.ts re-exports everything here, so every
// existing import of a name from "./tokens" keeps working.

/** The 19 FS 9.2 names. They keep their names, CSS variables and rules (FR-002), so nothing merged breaks. */
export const TOKEN_NAMES = [
  "color.brand.primary",
  "color.brand.dark",
  "color.brand.onPrimary",
  "color.surface",
  "color.surface.alt",
  "color.text",
  "color.text.muted",
  "color.link",
  "color.status.good",
  "color.status.steady",
  "color.status.cooling",
  "color.status.risk",
  "color.alert.overdue",
  "color.ai",
  "font.family",
  "font.size.body",
  "radius.card",
  "space.unit",
  "button.primary.case",
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

/** The semantic tokens F-050 adds (data-model.md 1.2). */
const NEW_TOKEN_NAMES = [
  "color.border", "color.focus.ring", "focus.ring.width", "focus.ring.offset", "color.avatar.background",
  "color.chart.category.1", "color.chart.category.2", "color.chart.category.3", "color.chart.category.4",
  "color.chart.category.5", "color.chart.category.6", "color.chart.category.7", "color.chart.category.8",
  "color.chart.sequence.1", "color.chart.sequence.2", "color.chart.sequence.3", "color.chart.sequence.4", "color.chart.sequence.5",
  "font.size.small", "font.size.title.3", "font.size.title.2", "font.size.title.1", "font.weight.regular", "font.weight.strong",
  "font.numeric", "line.height.body", "line.height.title",
  "elevation.1", "elevation.2", "elevation.3", "radius.small", "radius.pill",
  "space.1", "space.2", "space.3", "space.4", "space.5", "space.6",
  "motion.duration.short", "motion.duration.medium", "motion.easing.standard",
  "density.row.comfortable", "density.row.compact", "density.control.comfortable", "density.control.compact", "size.target.min",
] as const;

/** The semantic tokens F-051 adds: the theme (CR-F051-01; data-model.md 1). */
const THEME_TOKEN_NAMES = [
  "color.brand.light", "color.brand.line", "color.brand.accent", "color.canvas", "color.border.hairline",
  "color.kind.interaction", "color.kind.commitment", "color.kind.issue", "color.kind.risk",
  "color.tint.good.background", "color.tint.good.text", "color.tint.warn.background", "color.tint.warn.text",
  "color.tint.bad.background", "color.tint.bad.text", "color.tint.neutral.background", "color.tint.neutral.text",
  "font.weight.medium", "font.size.number", "space.xs", "space.sm",
  "button.secondary.case", "tab.label.case", "menu.item.case",
  // Theme version 2 (design-system.md sections 5 to 7).
  "color.brand.onAccent", "color.brand.accentHover",
  "color.sidebar.background", "color.sidebar.text", "color.sidebar.muted", "color.sidebar.hover", "color.sidebar.rule",
  "color.sidebar.current.background", "color.sidebar.current.text",
  "color.table.header", "color.tile.background", "color.tile.icon",
  "font.family.display", "font.size.chip", "radius.tile", "density.list.comfortable", "density.list.compact",
] as const;

/** The semantic tokens F-052 adds: theme version 3 (CR-F052-01; data-model.md sections 1 and 1.6). */
const VERSION_3_TOKEN_NAMES = [
  "color.text.heading", "color.sidebar.current.bar", "color.progress.track", "color.band.ink", "color.band.ink.risk",
  "font.size.input.touch",
] as const;

export const SEMANTIC_TOKEN_NAMES = [...TOKEN_NAMES, ...NEW_TOKEN_NAMES, ...THEME_TOKEN_NAMES, ...VERSION_3_TOKEN_NAMES] as const;
export type SemanticTokenName = (typeof SEMANTIC_TOKEN_NAMES)[number];
