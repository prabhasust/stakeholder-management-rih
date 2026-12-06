// The design tokens, three tiers (F-050 ADR-F050-01, FR-002; F-010 FR-017, FR-018).
//   base.ts             raw values per set (never a CSS variable)
//   tokens.ts (here)    semantic tokens: what a value is for. Screens use these. Colours point at a base token.
//   component-tokens.ts one primitive's token, a reference to one semantic token
// Every value is a PLACEHOLDER (FS 9.1 caution 1). The client's real values arrive as profile settings, never as code.
// The shape matches specs/010-web-app-shell/contracts/design-tokens.schema.json (2.0.0).
import { BASE_TOKENS, baseSetValues, baseValue, type BaseTokenName } from "./base";
import { COMPONENT_TOKENS } from "./component-tokens";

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

export const SEMANTIC_TOKEN_NAMES = [...TOKEN_NAMES, ...NEW_TOKEN_NAMES] as const;
export type SemanticTokenName = (typeof SEMANTIC_TOKEN_NAMES)[number];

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
};

/** Tokens that are not colours or shadows are the same in every set. Lengths are steps of the 8 px grid (FR-003). */
const SHARED: Partial<Record<SemanticTokenName, string>> = {
  "font.family": 'system-ui, "Segoe UI"',
  "font.size.body": "15px",
  "radius.card": "8px",
  "space.unit": "8px",
  "button.primary.case": "uppercase",
  "focus.ring.width": "3px",
  "focus.ring.offset": "2px",
  "font.size.small": "13px", "font.size.title.3": "18px", "font.size.title.2": "22px", "font.size.title.1": "28px",
  "font.weight.regular": "400", "font.weight.strong": "600",
  "font.numeric": "tabular-nums",
  "line.height.body": "1.5", "line.height.title": "1.25",
  "radius.small": "4px", "radius.pill": "999px",
  "space.1": "8px", "space.2": "16px", "space.3": "24px", "space.4": "32px", "space.5": "40px", "space.6": "48px",
  "motion.duration.short": "120ms", "motion.duration.medium": "200ms", "motion.easing.standard": "cubic-bezier(0.2, 0, 0, 1)",
  "density.row.comfortable": "48px", "density.row.compact": "36px",
  "density.control.comfortable": "40px", "density.control.compact": "32px",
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
  tokenSetVersion: "2.0.0",
  valueStatusNote: "Placeholder values, not a brand (FS §9.1 caution 1). Replaced by the client's values as settings.",
  sets: { light: buildSet("light"), dark: buildSet("dark"), contrast: buildSet("contrast") } as Record<TokenSetName, TokenSetValues>,
} as const;

const HEX_COLOUR = /^#[0-9A-Fa-f]{6}$/;

/** What a profile may set each non-colour token to. Mirrors the profile schema's `tokenOverrides`; the apply step checks it again (T-08). */
const SAFE_VALUE: Record<"font.family" | "font.size.body" | "radius.card" | "space.unit" | "button.primary.case", RegExp> = {
  "font.family": /^[A-Za-z0-9 ,'-]{1,120}$/,
  "font.size.body": /^1[4-6]px$/,
  "radius.card": /^[0-9]{1,2}px$/,
  "space.unit": /^8px$/,
  "button.primary.case": /^uppercase$/,
};

export function isTokenName(name: string): name is TokenName {
  return (TOKEN_NAMES as readonly string[]).includes(name);
}

export function isSemanticTokenName(name: string): name is SemanticTokenName {
  return (SEMANTIC_TOKEN_NAMES as readonly string[]).includes(name);
}

/**
 * True when `name` may be overridden by a profile and `value` is safe: a semantic colour token with a six-digit hex,
 * or one of the five non-colour FS 9.2 tokens with its strict pattern. Nothing else is overridable (T-01, T-08), so a
 * base name, a shadow, a length and a duration are always refused.
 */
export function isSafeTokenValue(name: string, value: unknown): boolean {
  if (typeof value !== "string" || !isSemanticTokenName(name)) return false;
  if (name.startsWith("color.")) return HEX_COLOUR.test(value);
  const pattern = SAFE_VALUE[name as keyof typeof SAFE_VALUE];
  return pattern !== undefined && pattern.test(value);
}

/** One row of the token document's catalogue: its tier, group and whether a profile may override it. */
function catalogueRow(name: string, tier: "semantic" | "component") {
  const group = name.startsWith("color.chart") ? "chart" : name.startsWith("color.") ? "colour" : name.startsWith("font.") || name.startsWith("line.") ? "type"
    : name.startsWith("space.") ? "space" : name.startsWith("radius.") ? "radius" : name.startsWith("elevation.") ? "elevation" : name.startsWith("motion.") ? "motion"
    : name.startsWith("density.") || name.startsWith("size.") ? "density" : name.startsWith("focus.") ? "focus" : name.startsWith("button.") ? "button" : "colour";
  const overridable = tier === "semantic" && (name.startsWith("color.") || ["font.family", "font.size.body", "radius.card"].includes(name));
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
