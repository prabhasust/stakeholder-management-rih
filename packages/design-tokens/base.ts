// Base tokens: the raw values, one per value set (F-050 ADR-F050-01, FR-002).
// A base token is never a CSS custom property and no screen reads one: semantic tokens (tokens.ts) point at a base
// token by name and the package turns that into a value when it builds each set. Changing a base value is how the
// contrast report is satisfied (README rule); the semantic names stay as they are. Every value is a PLACEHOLDER
// (FS 9.1 caution 1): warm neutrals, a deep green brand and an amber accent (design/design-system.md section 6,
// version 2), taken from no organisation's brand.

type SetName = "light" | "dark" | "contrast";

/** The three values of one base token, in the order light, dark, contrast. */
type Triple = readonly [light: string, dark: string, contrast: string];

/** `base.<group>.<step>`, for example `base.grey.90`. */
export const BASE_TOKENS = {
  // Warm neutrals: the canvas, the card, text, borders.
  "base.grey.0": ["#FFFFFF", "#1A201D", "#000000"],
  "base.grey.3": ["#F6F4EE", "#111613", "#000000"],
  "base.grey.5": ["#F2F1EB", "#242C28", "#0A0A0A"],
  "base.grey.10": ["#E6E2D8", "#333D38", "#8C8C8C"],
  // The avatar and skeleton fill. One step off the "good" tint below: a brand replaces this one and not the status tint,
  // so the two must not share a value.
  "base.grey.15": ["#E3EDE6", "#34403A", "#262626"],
  // Control edges: darker than the card border so an input is still found at 3:1.
  "base.grey.50": ["#8A877B", "#7F8C85", "#FFFFFF"],
  "base.grey.70": ["#5E6862", "#B6C2BB", "#E6E6E6"],
  "base.grey.90": ["#1E2A25", "#EEF3F0", "#FFFFFF"],
  // The brand and what is drawn on it. `10` is the mint that fills a selected row, pill and avatar.
  "base.accent.0": ["#FFFFFF", "#06140F", "#000000"],
  "base.accent.10": ["#DCEFE3", "#1B3A2E", "#1F1F00"],
  "base.accent.30": ["#A9C3B7", "#06231B", "#000000"],
  "base.accent.60": ["#0E3B2E", "#8FCFB2", "#FFFF66"],
  "base.accent.80": ["#164C3C", "#B3E2CC", "#FFD400"],
  // The amber action, its hover shade and the dark words on it.
  "base.amber.50": ["#F2A93B", "#F2B35A", "#FFC857"],
  "base.amber.60": ["#E39A2C", "#F6C27A", "#FFD98A"],
  "base.amber.ink": ["#1E2A25", "#1E1500", "#000000"],
  "base.link.50": ["#0E3B2E", "#8FCFB2", "#8CD9FF"],
  "base.focus.50": ["#0E3B2E", "#8FCFB2", "#FFFF66"],
  // The sidebar is its own surface: it stays deep green in the light and dark sets while the brand ink gets lighter in dark.
  "base.side.background": ["#0E3B2E", "#0A2A21", "#000000"],
  "base.side.text": ["#E7F0EB", "#E7F0EB", "#FFFFFF"],
  "base.side.muted": ["#A9C3B7", "#A9C3B7", "#E6E6E6"],
  "base.side.hover": ["#164C3C", "#143B2F", "#262626"],
  "base.side.rule": ["#2C5A4B", "#24493C", "#8C8C8C"],
  "base.side.current": ["#DCEFE3", "#DCEFE3", "#FFFF66"],
  "base.side.current-text": ["#0E3B2E", "#0E3B2E", "#000000"],
  // The table header row and the icon tile at the start of a list row.
  "base.table.header": ["#EEF0EC", "#242C28", "#0A0A0A"],
  "base.tile.background": ["#E6F0EA", "#1F332A", "#000000"],
  "base.tile.icon": ["#1F5A45", "#9BD3B8", "#FFFF66"],
  // The four kinds of item: kept for later charts; a kind is shown by its icon tile and its word.
  "base.kind.interaction": ["#1D9E75", "#3FC298", "#66FFC2"],
  "base.kind.commitment": ["#378ADD", "#6FB0F0", "#99CCFF"],
  "base.kind.issue": ["#D4537E", "#E884A6", "#FFB3D9"],
  "base.kind.risk": ["#EF9F27", "#F2B35A", "#FFC857"],
  // Meaning colours: each is always shown with an icon and a word (UI-C3). The tint pairs are the status chips.
  "base.status.good": ["#3E9A57", "#6FCF74", "#66FF8C"],
  "base.status.steady": ["#546E7A", "#9DB4C0", "#CCE0F5"],
  "base.status.cooling": ["#A96A12", "#F2B35A", "#FFC857"],
  "base.status.risk": ["#C93B3A", "#FF8A80", "#FF9494"],
  "base.tint.good": ["#E4EEE7", "#1F3A2E", "#000000"],
  "base.tint.good-text": ["#23463A", "#CDE9DA", "#66FF8C"],
  "base.tint.warn": ["#FCE7B3", "#3A2A0E", "#000000"],
  "base.tint.warn-text": ["#5A3B00", "#F6D29B", "#FFC857"],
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
  // Shadows: three steps (FR-003). Step 1 is the card's thin warm border drawn as a 1px ring with no blur
  // (design-system.md 7: cards have a border and no shadow).
  "base.shadow.1": ["0 0 0 1px #E6E2D8", "0 0 0 1px #333D38", "none"],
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
