// Base tokens: the raw values, one per value set (F-050 ADR-F050-01, FR-002).
// A base token is never a CSS custom property and no screen reads one: semantic tokens (tokens.ts) point at a base
// token by name and the package turns that into a value when it builds each set. Changing a base value is how the
// contrast report is satisfied (README rule); the semantic names stay as they are. Every value is a PLACEHOLDER
// (FS 9.1 caution 1): theme version 3, slate text on pale blue-grey with a navy brand and an orange accent
// (design/design-system.md section 0; F-052 data-model.md section 1), taken from no organisation's brand. The light
// values follow the product owner's palette of 9 Dec 2026 (FU-F052-06).
// A step keeps its older name when its colour changes (for example `base.amber.*` is now terracotta), so no
// semantic token has to move.

type SetName = "light" | "dark" | "contrast";

/** The three values of one base token, in the order light, dark, contrast. */
type Triple = readonly [light: string, dark: string, contrast: string];

/** `base.<group>.<step>`, for example `base.grey.90`. */
export const BASE_TOKENS = {
  // Neutrals: the canvas, the card, text, borders.
  "base.grey.0": ["#FFFFFF", "#1A2130", "#000000"],
  "base.grey.3": ["#F6F8FB", "#111620", "#000000"],
  "base.grey.5": ["#EDF0F6", "#232B3C", "#0A0A0A"],
  "base.grey.10": ["#D9E3EE", "#333D52", "#8C8C8C"],
  // The avatar and skeleton fill.
  "base.grey.15": ["#EBEEF5", "#2F394E", "#262626"],
  // Control edges: darker than the card border so an input is still found at 3:1.
  "base.grey.50": ["#7A8499", "#7C879D", "#FFFFFF"],
  "base.grey.70": ["#667085", "#A3AEC1", "#E6E6E6"],
  "base.grey.90": ["#5D6D83", "#C3CCDB", "#FFFFFF"],
  // Titles, headings and labels: one step stronger than body text.
  "base.text.heading": ["#405473", "#E4E9F2", "#FFFFFF"],
  // The brand and what is drawn on it. `10` is the pale tint of a selected row, pill and avatar; `60` is also the
  // navy summary strip on Home, with `0` for its numbers and `30` for its labels.
  "base.accent.0": ["#FFFFFF", "#101A33", "#000000"],
  "base.accent.10": ["#E8EFF8", "#26334D", "#1F1F00"],
  "base.accent.30": ["#CCD9EB", "#1C2745", "#000000"],
  "base.accent.60": ["#20365D", "#A9BCEB", "#FFFF66"],
  "base.accent.80": ["#1C2745", "#C3D1F2", "#FFD400"],
  // The warm accent: the primary action, the selected-item bar and the notification dot. `ink` is the primary
  // action's words.
  "base.amber.50": ["#F47721", "#E3A081", "#FFC857"],
  "base.amber.60": ["#E0661A", "#EDB79E", "#FFD98A"],
  "base.amber.ink": ["#141C4E", "#101A33", "#000000"],
  "base.link.50": ["#28375D", "#A9BCEB", "#8CD9FF"],
  "base.focus.50": ["#28375D", "#A9BCEB", "#FFFF66"],
  // The sidebar is its own surface: the owner's slate in the light set, with dark navy words and a pale selected item
  // (owner 9 Dec 2026, design/design-system.md section 0.7), and a profile may still make it dark.
  "base.side.background": ["#8491A5", "#151C29", "#000000"],
  "base.side.text": ["#091D3C", "#C3CCDB", "#FFFFFF"],
  "base.side.muted": ["#1C263B", "#A3AEC1", "#E6E6E6"],
  "base.side.hover": ["#8D9AAE", "#1F2839", "#262626"],
  "base.side.rule": ["#727F93", "#2A3346", "#8C8C8C"],
  "base.side.current": ["#DDEAF8", "#26334D", "#FFFF66"],
  "base.side.current-text": ["#405473", "#E4E9F2", "#000000"],
  "base.side.current-bar": ["#D35D0E", "#E3A081", "#000000"],
  // The table header row and the icon tile at the start of a list row.
  "base.table.header": ["#ECEFF5", "#232B3C", "#0A0A0A"],
  "base.tile.background": ["#EDF0F6", "#2A3346", "#000000"],
  "base.tile.icon": ["#465469", "#C3CCDB", "#FFFF66"],
  // The four kinds of item: kept for later charts; a kind is shown by its icon tile and its word.
  "base.kind.interaction": ["#1D9E75", "#3FC298", "#66FFC2"],
  "base.kind.commitment": ["#378ADD", "#6FB0F0", "#99CCFF"],
  "base.kind.issue": ["#D4537E", "#E884A6", "#FFB3D9"],
  "base.kind.risk": ["#EF9F27", "#F2B35A", "#FFC857"],
  // Meaning colours: each is always shown with an icon and a word (UI-C3). The tint pairs are the status chips.
  "base.status.good": ["#53955B", "#7CC686", "#66FF8C"],
  "base.status.steady": ["#7F8895", "#9BA6B6", "#CCE0F5"],
  "base.status.cooling": ["#B07D36", "#F5BC66", "#FFC857"],
  "base.status.risk": ["#C93B3A", "#FF8A80", "#FF9494"],
  "base.tint.good": ["#EDF0F6", "#2A3346", "#000000"],
  "base.tint.good-text": ["#465469", "#D5DCE8", "#66FF8C"],
  "base.tint.warn": ["#FBF1D7", "#3A2D14", "#000000"],
  "base.tint.warn-text": ["#6B4A0B", "#F6D29B", "#FFC857"],
  "base.tint.bad": ["#FCEBEB", "#3D1818", "#000000"],
  "base.tint.bad-text": ["#791F1F", "#F7BDBD", "#FF9494"],
  "base.tint.neutral": ["#EDF0F6", "#2A3346", "#000000"],
  "base.tint.neutral-text": ["#465469", "#D5DCE8", "#FFFFFF"],
  "base.status.overdue": ["#8E1B1B", "#FF9E9E", "#FFB3B3"],
  "base.ai.50": ["#5B4B9A", "#B8A9F0", "#D9CCFF"],
  // The unfilled part of a progress bar, and the figures drawn on a meaning-colour band.
  "base.progress.track": ["#E8EEF2", "#232B3C", "#0A0A0A"],
  "base.band.ink": ["#000000", "#101A33", "#000000"],
  "base.band.ink-risk": ["#FFFFFF", "#101A33", "#000000"],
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
  // Shadows: three steps (FR-003). Step 1 is the card's thin border drawn as a 1px ring with no blur
  // (design-system.md 7: cards have a border and no shadow).
  "base.shadow.1": ["0 0 0 1px #D9E3EE", "0 0 0 1px #333D52", "none"],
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
