// Base tokens: the raw values, one per value set (F-050 ADR-F050-01, FR-002).
// A base token is never a CSS custom property and no screen reads one: semantic tokens (tokens.ts) point at a base
// token by name and the package turns that into a value when it builds each set. Changing a base value is how the
// contrast report is satisfied (README rule); the semantic names stay as they are. Every value is a PLACEHOLDER
// (FS 9.1 caution 1): neutral greys, a deep teal brand and an amber accent (design/design-system.md section 6), taken
// from no organisation's brand.

type SetName = "light" | "dark" | "contrast";

/** The three values of one base token, in the order light, dark, contrast. */
type Triple = readonly [light: string, dark: string, contrast: string];

/** `base.<group>.<step>`, for example `base.grey.90`. */
export const BASE_TOKENS = {
  // Neutrals: the canvas, the card, text, borders.
  "base.grey.0": ["#FFFFFF", "#1B1F23", "#000000"],
  "base.grey.3": ["#F1F3F4", "#121518", "#000000"],
  "base.grey.5": ["#F6F8F8", "#262C33", "#0A0A0A"],
  "base.grey.10": ["#E3E6E8", "#333A41", "#8C8C8C"],
  "base.grey.15": ["#E8EBED", "#3A424B", "#262626"],
  "base.grey.50": ["#848E93", "#7D8995", "#FFFFFF"],
  "base.grey.70": ["#5F6B70", "#B8C1CA", "#E6E6E6"],
  "base.grey.90": ["#1F2A2E", "#F1F3F5", "#FFFFFF"],
  // The brand and what is drawn on it. `tint` fills a selected row and an avatar; `line` is the bar on the current item.
  "base.accent.0": ["#FFFFFF", "#04120E", "#000000"],
  "base.accent.10": ["#E1F5EE", "#103328", "#1F1F00"],
  "base.accent.30": ["#9FE1CB", "#06231B", "#000000"],
  "base.accent.60": ["#0F6E56", "#4DB89A", "#FFFF66"],
  "base.accent.80": ["#085041", "#78D3B8", "#FFD400"],
  "base.amber.50": ["#EF9F27", "#F2B35A", "#FFC857"],
  "base.link.50": ["#0F6E56", "#6FD0B2", "#8CD9FF"],
  "base.focus.50": ["#0F6E56", "#6FD0B2", "#FFFF66"],
  // The four kinds of item (design-system.md section 6): a decorative strip, always with an icon and the kind's word.
  "base.kind.interaction": ["#1D9E75", "#3FC298", "#66FFC2"],
  "base.kind.commitment": ["#378ADD", "#6FB0F0", "#99CCFF"],
  "base.kind.issue": ["#D4537E", "#E884A6", "#FFB3D9"],
  "base.kind.risk": ["#EF9F27", "#F2B35A", "#FFC857"],
  // Meaning colours: each is always shown with an icon and a word (UI-C3). The tint pairs are the status chips.
  "base.status.good": ["#3B7F22", "#6FCF74", "#66FF8C"],
  "base.status.steady": ["#546E7A", "#9DB4C0", "#CCE0F5"],
  "base.status.cooling": ["#A96A12", "#F2B35A", "#FFC857"],
  "base.status.risk": ["#C93B3A", "#FF8A80", "#FF9494"],
  "base.tint.good": ["#EAF3DE", "#1E3315", "#000000"],
  "base.tint.good-text": ["#27500A", "#C3E8A8", "#66FF8C"],
  "base.tint.warn": ["#FAEEDA", "#3A2A0E", "#000000"],
  "base.tint.warn-text": ["#633806", "#F6D29B", "#FFC857"],
  "base.tint.bad": ["#FCEBEB", "#3D1818", "#000000"],
  "base.tint.bad-text": ["#791F1F", "#F7BDBD", "#FF9494"],
  "base.tint.neutral": ["#ECEFF1", "#2C333A", "#000000"],
  "base.tint.neutral-text": ["#37474F", "#D5DEE4", "#FFFFFF"],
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
  "base.shadow.1": ["0 1px 3px #00000017", "0 1px 3px #00000066", "none"],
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
