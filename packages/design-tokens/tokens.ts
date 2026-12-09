// The design tokens, three tiers (F-050 ADR-F050-01, FR-002; F-010 FR-017, FR-018).
//   base.ts             raw values per set (never a CSS variable)
//   tokens.ts (here)    semantic tokens: what a value is for. Screens use these. Colours point at a base token.
//   component-tokens.ts one primitive's token, a reference to one semantic token
// Every value is a PLACEHOLDER (FS 9.1 caution 1). The client's real values arrive as profile settings, never as code.
// The shape matches specs/010-web-app-shell/contracts/design-tokens.schema.json (2.0.0).
import { BASE_TOKENS, baseSetValues, baseValue, type BaseTokenName } from "./base";
import { COMPONENT_TOKENS } from "./component-tokens";

// The names live in semantic-names.ts, so component-tokens.ts can read them without importing this file (no cycle).
// They are re-exported here: every import of a name from "./tokens" keeps working.
import { SEMANTIC_TOKEN_NAMES, TOKEN_NAMES, type SemanticTokenName, type TokenName } from "./semantic-names";
export { SEMANTIC_TOKEN_NAMES, TOKEN_NAMES };
export type { SemanticTokenName, TokenName };

/** `light` is the default; `dark` and `contrast` are the Teams themes (FR-028). */
export type TokenSetName = "light" | "dark" | "contrast";
export const TOKEN_SET_NAMES: readonly TokenSetName[] = ["light", "dark", "contrast"];

export interface TokenEntry {
  value: string;
  /** True until the design lead records the client's brand value (FR-018, OI-03). */
  placeholder: boolean;
}

export type TokenSetValues = Record<SemanticTokenName, TokenEntry>;

/** Overrides for one value set: only token names, only the values `isSafeTokenValue` accepts. */
export type TokenOverrides = Partial<Record<string, string>>;

/** The base token each semantic colour (and shadow) takes its value from. Same in every set; the base holds the set's value. */
const BASE_OF: Partial<Record<SemanticTokenName, BaseTokenName>> = {
  "color.brand.primary": "base.accent.60",
  "color.brand.dark": "base.accent.80",
  "color.brand.onPrimary": "base.accent.0",
  "color.surface": "base.grey.0",
  "color.surface.alt": "base.grey.5",
  "color.text": "base.grey.90",
  "color.text.muted": "base.grey.70",
  "color.link": "base.link.50",
  "color.status.good": "base.status.good",
  "color.status.steady": "base.status.steady",
  "color.status.cooling": "base.status.cooling",
  "color.status.risk": "base.status.risk",
  "color.alert.overdue": "base.status.overdue",
  "color.ai": "base.ai.50",
  "color.border": "base.grey.50",
  "color.focus.ring": "base.focus.50",
  "color.avatar.background": "base.grey.15",
  "color.chart.category.1": "base.chart.c1", "color.chart.category.2": "base.chart.c2",
  "color.chart.category.3": "base.chart.c3", "color.chart.category.4": "base.chart.c4",
  "color.chart.category.5": "base.chart.c5", "color.chart.category.6": "base.chart.c6",
  "color.chart.category.7": "base.chart.c7", "color.chart.category.8": "base.chart.c8",
  "color.chart.sequence.1": "base.chart.s1", "color.chart.sequence.2": "base.chart.s2",
  "color.chart.sequence.3": "base.chart.s3", "color.chart.sequence.4": "base.chart.s4", "color.chart.sequence.5": "base.chart.s5",
  "elevation.1": "base.shadow.1", "elevation.2": "base.shadow.2", "elevation.3": "base.shadow.3",
  // F-051: the theme.
  "color.brand.light": "base.accent.10",
  "color.brand.line": "base.accent.30",
  "color.brand.accent": "base.amber.50",
  "color.canvas": "base.grey.3",
  "color.brand.onAccent": "base.amber.ink", "color.brand.accentHover": "base.amber.60",
  "color.sidebar.background": "base.side.background", "color.sidebar.text": "base.side.text",
  "color.sidebar.muted": "base.side.muted", "color.sidebar.hover": "base.side.hover", "color.sidebar.rule": "base.side.rule",
  "color.sidebar.current.background": "base.side.current", "color.sidebar.current.text": "base.side.current-text",
  "color.table.header": "base.table.header", "color.tile.background": "base.tile.background", "color.tile.icon": "base.tile.icon",
  "color.border.hairline": "base.grey.10",
  "color.kind.interaction": "base.kind.interaction", "color.kind.commitment": "base.kind.commitment",
  "color.kind.issue": "base.kind.issue", "color.kind.risk": "base.kind.risk",
  "color.tint.good.background": "base.tint.good", "color.tint.good.text": "base.tint.good-text",
  "color.tint.warn.background": "base.tint.warn", "color.tint.warn.text": "base.tint.warn-text",
  "color.tint.bad.background": "base.tint.bad", "color.tint.bad.text": "base.tint.bad-text",
  "color.tint.neutral.background": "base.tint.neutral", "color.tint.neutral.text": "base.tint.neutral-text",
  // F-052: theme version 3.
  "color.text.heading": "base.text.heading", "color.sidebar.current.bar": "base.side.current-bar",
  "color.progress.track": "base.progress.track", "color.band.ink": "base.band.ink", "color.band.ink.risk": "base.band.ink-risk",
};

// The device's own interface font: no font file is loaded (design-system.md 5).
const INTERFACE_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** Tokens that are not colours or shadows are the same in every set. Lengths are steps of the 8 px grid (FR-003). */
const SHARED: Partial<Record<SemanticTokenName, string>> = {
  "font.family": INTERFACE_FONT,
  "font.size.body": "12px",
  // Theme version 3 has one family: titles and large numbers use the interface font too (F-052 FR-002).
  "font.family.display": INTERFACE_FONT,
  // A field's text on a phone: under 16px, mobile Safari zooms the page when the field takes focus (FR-026).
  "font.size.input.touch": "16px",
  "radius.card": "16px",
  "radius.tile": "12px",
  "space.unit": "8px",
  "button.primary.case": "none", "button.secondary.case": "none", "tab.label.case": "none", "menu.item.case": "none",
  "focus.ring.width": "2px",
  "focus.ring.offset": "2px",
  "font.size.chip": "11px", "font.size.small": "11px", "font.size.title.3": "12px", "font.size.title.2": "13px", "font.size.title.1": "18px",
  "font.size.number": "20px",
  "font.weight.regular": "400", "font.weight.medium": "500", "font.weight.strong": "600",
  "font.numeric": "tabular-nums",
  "line.height.body": "1.47", "line.height.title": "1.2",
  "radius.small": "10px", "radius.pill": "999px",
  "space.xs": "4px", "space.sm": "12px",
  "space.1": "8px", "space.2": "16px", "space.3": "24px", "space.4": "32px", "space.5": "40px", "space.6": "48px",
  "motion.duration.short": "120ms", "motion.duration.medium": "200ms", "motion.easing.standard": "cubic-bezier(0.2, 0, 0, 1)",
  "density.row.comfortable": "44px", "density.row.compact": "36px",
  "density.list.comfortable": "72px", "density.list.compact": "48px",
  "density.control.comfortable": "44px", "density.control.compact": "36px",
  "size.target.min": "32px",
};

function buildSet(set: TokenSetName): TokenSetValues {
  const values = {} as TokenSetValues;
  for (const name of SEMANTIC_TOKEN_NAMES) {
    const base = BASE_OF[name];
    const value = base !== undefined ? baseValue(base, set) : SHARED[name];
    if (value === undefined) throw new Error(`The token ${name} has neither a base token nor a shared value.`);
    values[name] = { value, placeholder: true };
  }
  return values;
}

export const DESIGN_TOKENS = {
  tokenSetVersion: "2.2.0",
  valueStatusNote: "Placeholder values, not a brand (FS §9.1 caution 1). Replaced by the client's values as settings.",
  sets: { light: buildSet("light"), dark: buildSet("dark"), contrast: buildSet("contrast") } as Record<TokenSetName, TokenSetValues>,
} as const;

const HEX_COLOUR = /^#[0-9A-Fa-f]{6}$/;

/** What a profile may set each non-colour token to. Mirrors the profile schema's `tokenOverrides`; the apply step checks it again (T-08). */
const SAFE_VALUE: Record<"font.family" | "radius.card" | "space.unit" | "button.primary.case", RegExp> = {
  // No text size is here: the type scale is fixed, so no profile can break the layout (F-052 FR-027).
  "font.family": /^[A-Za-z0-9 ,'-]{1,120}$/,
  "radius.card": /^[0-9]{1,2}px$/,
  "space.unit": /^8px$/,
  // Sentence case everywhere (FR-032): capitals are no longer a value a profile can choose.
  "button.primary.case": /^none$/,
};

export function isTokenName(name: string): name is TokenName {
  return (TOKEN_NAMES as readonly string[]).includes(name);
}

export function isSemanticTokenName(name: string): name is SemanticTokenName {
  return (SEMANTIC_TOKEN_NAMES as readonly string[]).includes(name);
}

/**
 * True when `name` may be overridden by a profile and `value` is safe: a semantic colour token with a six-digit hex,
 * or one of the four non-colour tokens of SAFE_VALUE with its strict pattern. Nothing else is overridable (T-01, T-08),
 * so a base name, a shadow, a text size, a length and a duration are always refused.
 */
export function isSafeTokenValue(name: string, value: unknown): boolean {
  if (typeof value !== "string" || !isSemanticTokenName(name)) return false;
  if (name.startsWith("color.")) return HEX_COLOUR.test(value);
  const pattern = SAFE_VALUE[name as keyof typeof SAFE_VALUE];
  return pattern !== undefined && pattern.test(value);
}

/** A colour whose default follows another colour a profile sets (F-052 research R-03). */
const FOLLOWS: Partial<Record<SemanticTokenName, SemanticTokenName>> = {
  "color.sidebar.current.bar": "color.brand.accent",
};

/**
 * The value of one token in one set once a profile's overrides are applied. The page and the contrast report both ask
 * here, so what is checked is what is drawn. An unsafe override is ignored. A profile that sets its accent and no bar
 * colour gets a bar in that accent (F-052 FR-015).
 */
export function resolveColour(set: TokenSetName, name: SemanticTokenName, overrides: Partial<Record<TokenSetName, TokenOverrides>>): string {
  const safeOverride = (token: SemanticTokenName): string | undefined => {
    const value = overrides[set]?.[token];
    return value !== undefined && isSafeTokenValue(token, value) ? value : undefined;
  };
  const followed = FOLLOWS[name];
  return safeOverride(name) ?? (followed === undefined ? undefined : safeOverride(followed)) ?? DESIGN_TOKENS.sets[set][name].value;
}

/** One row of the token document's catalogue: its tier, group and whether a profile may override it. */
function catalogueRow(name: string, tier: "semantic" | "component") {
  const group = name.startsWith("color.chart") ? "chart" : name.startsWith("color.") ? "colour" : name.startsWith("font.") || name.startsWith("line.") ? "type"
    : name.startsWith("space.") ? "space" : name.startsWith("radius.") ? "radius" : name.startsWith("elevation.") ? "elevation" : name.startsWith("motion.") ? "motion"
    : name.startsWith("density.") || name.startsWith("size.") ? "density" : name.startsWith("focus.") ? "focus" : name.startsWith("button.") ? "button" : "colour";
  const overridable = tier === "semantic" && (name.startsWith("color.") || ["font.family", "radius.card"].includes(name));
  return { tier, group, overridable };
}

/** The document `design-tokens.schema.json` 2.0.0 describes: catalogue, base values, the three sets and component tokens. */
export function buildTokenDocument(componentTokens: Record<string, { ref: string }> = COMPONENT_TOKENS) {
  const base = Object.fromEntries(
    TOKEN_SET_NAMES.map((set) => [set, Object.fromEntries(Object.entries(baseSetValues(set)).map(([name, value]) => [name, { value, placeholder: true }]))]),
  ) as Record<TokenSetName, Record<string, TokenEntry>>;
  const catalogue = Object.fromEntries([
    ...SEMANTIC_TOKEN_NAMES.map((name) => [name, catalogueRow(name, "semantic")]),
    ...Object.keys(componentTokens).map((name) => [name, catalogueRow(name, "component")]),
  ]);
  return {
    tokenSetVersion: DESIGN_TOKENS.tokenSetVersion,
    valueStatusNote: DESIGN_TOKENS.valueStatusNote,
    catalogue,
    base,
    sets: DESIGN_TOKENS.sets,
    components: componentTokens,
  };
}

export { BASE_TOKENS };
