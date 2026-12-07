// Base tokens: the raw values, one per value set (F-050 ADR-F050-01, FR-002).
// A base token is never a CSS custom property and no screen reads one: semantic tokens (tokens.ts) point at a base
// token by name and the package turns that into a value when it builds each set. Changing a base value is how the
// contrast report is satisfied (README rule); the semantic names stay as they are. Every value is a PLACEHOLDER
// (FS 9.1 caution 1): neutral greys, one blue-grey accent, taken from no organisation's brand.

type SetName = "light" | "dark" | "contrast";

/** The three values of one base token, in the order light, dark, contrast. */
type Triple = readonly [light: string, dark: string, contrast: string];

/** `base.<group>.<step>`, for example `base.grey.90`. */
export const BASE_TOKENS = {
  // Neutrals: the canvas, the card, text, borders.
  "base.grey.0": ["#FFFFFF", "#1B1F23", "#000000"],
  "base.grey.5": ["#F2F4F6", "#262C33", "#0A0A0A"],
  "base.grey.15": ["#E1E5EA", "#3A424B", "#262626"],
  "base.grey.50": ["#7B8794", "#7D8995", "#FFFFFF"],
  "base.grey.70": ["#52606D", "#B8C1CA", "#E6E6E6"],
  "base.grey.90": ["#1F2933", "#F1F3F5", "#FFFFFF"],
  // The accent and what is drawn on it.
  "base.accent.0": ["#FFFFFF", "#0F1A24", "#000000"],
  "base.accent.60": ["#3F5B73", "#8FB3D1", "#FFFF66"],
  "base.accent.80": ["#2B3F50", "#6F97B8", "#FFD400"],
  "base.link.50": ["#1F5FA8", "#7DB3E8", "#8CD9FF"],
  "base.focus.50": ["#1F5FA8", "#7DB3E8", "#FFFF66"],
  // Meaning colours: each is always shown with an icon and a word (UI-C3).
  "base.status.good": ["#2E7D32", "#6FCF74", "#66FF8C"],
  "base.status.steady": ["#546E7A", "#9DB4C0", "#CCE0F5"],
  "base.status.cooling": ["#B26A00", "#F2B35A", "#FFC857"],
  "base.status.risk": ["#B3261E", "#FF8A80", "#FF9494"],
  "base.status.overdue": ["#8E1B1B", "#FF9E9E", "#FFB3B3"],
  "base.ai.50": ["#5B4B9A", "#B8A9F0", "#D9CCFF"],
  // Chart hues (P-03): eight for categories, five steps for scales. None repeats a meaning colour above.
  "base.chart.c1": ["#2F6DB5", "#8DB8F0", "#99CCFF"],
  "base.chart.c2": ["#A1572B", "#F0A877", "#FFB380"],
  "base.chart.c3": ["#3D7F6E", "#7FD1BC", "#80FFDD"],
  "base.chart.c4": ["#8A3F8F", "#D9A3DD", "#F0B3FF"],
  "base.chart.c5": ["#5E6B12", "#C9D46E", "#E6FF80"],
  "base.chart.c6": ["#B23A6A", "#F29BBE", "#FFB3D9"],
  "base.chart.c7": ["#4F5DA8", "#A9B3F2", "#B3BFFF"],
  "base.chart.c8": ["#6D5A4B", "#CBB8A6", "#E6D5C3"],
  "base.chart.s1": ["#6A8CAB", "#6F8FAD", "#8FB8E0"],
  "base.chart.s2": ["#557A9C", "#86A6C3", "#A6C8E8"],
  "base.chart.s3": ["#43678A", "#9DBCD8", "#BDD8F0"],
  "base.chart.s4": ["#335576", "#B5D2EA", "#D4E7F7"],
  "base.chart.s5": ["#234260", "#CFE6F8", "#EBF5FF"],
  // Shadows: three steps (FR-003). The contrast set draws an outline instead, so each is none there.
  "base.shadow.1": ["0 1px 2px #00000026", "0 1px 2px #00000066", "none"],
  "base.shadow.2": ["0 4px 12px #00000033", "0 4px 12px #00000080", "none"],
  "base.shadow.3": ["0 8px 24px #00000040", "0 8px 24px #000000A6", "none"],
} as const satisfies Record<string, Triple>;

export type BaseTokenName = keyof typeof BASE_TOKENS;

const SET_POSITION: Record<SetName, 0 | 1 | 2> = { light: 0, dark: 1, contrast: 2 };

/** The value of one base token in one set. */
export function baseValue(name: BaseTokenName, set: SetName): string {
  return BASE_TOKENS[name][SET_POSITION[set]];
}

/** Every base token with its value in one set, for the token document. */
export function baseSetValues(set: SetName): Record<BaseTokenName, string> {
  return Object.fromEntries((Object.keys(BASE_TOKENS) as BaseTokenName[]).map((name) => [name, baseValue(name, set)])) as Record<BaseTokenName, string>;
}
