// The foreground and background token pairs the screens use, and the contrast each needs (F-010 FR-019; F-050 FR-006;
// data-model.md 2.2; WCAG 2.1 AA): text needs 4.5 to 1; large text and interface parts need 3 to 1.
// Each pair says which primitives and patterns draw it (`usedBy`, ids of contracts/design-system-ui.md), so the
// report shows what a failing pair would break. A pair no one draws is not listed.
import type { SemanticTokenName } from "./tokens";

export type PairKind = "text" | "large-text-or-interface";

export interface TokenPair {
  foreground: SemanticTokenName;
  background: SemanticTokenName;
  kind: PairKind;
  usedBy: readonly string[];
}

export const REQUIRED_RATIO: Record<PairKind, number> = { text: 4.5, "large-text-or-interface": 3 };

const text = (foreground: SemanticTokenName, background: SemanticTokenName, ...usedBy: string[]): TokenPair => ({ foreground, background, kind: "text", usedBy });
const part = (foreground: SemanticTokenName, background: SemanticTokenName, ...usedBy: string[]): TokenPair => ({ foreground, background, kind: "large-text-or-interface", usedBy });

const SURFACES = ["color.surface", "color.surface.alt"] as const;
const CHART_COLOURS = [
  "color.chart.category.1", "color.chart.category.2", "color.chart.category.3", "color.chart.category.4",
  "color.chart.category.5", "color.chart.category.6", "color.chart.category.7", "color.chart.category.8",
  "color.chart.sequence.1", "color.chart.sequence.2", "color.chart.sequence.3", "color.chart.sequence.4", "color.chart.sequence.5",
] as const;
/** The meaning colours: drawn as a chip border and icon, always with a word (UI-C3). */
const MEANING_COLOURS = ["color.status.good", "color.status.steady", "color.status.cooling", "color.status.risk", "color.alert.overdue", "color.ai"] as const;

export const TOKEN_PAIRS: readonly TokenPair[] = [
  // F-010's nine pairs, unchanged.
  text("color.text", "color.surface", "UI-07", "UI-10", "UI-11"),
  text("color.text", "color.surface.alt", "UI-07", "UI-12"),
  text("color.text.muted", "color.surface", "UI-07", "UI-14"),
  text("color.text.muted", "color.surface.alt", "UI-07", "UI-12"),
  text("color.link", "color.surface", "UI-06", "UI-07"),
  text("color.brand.onPrimary", "color.brand.primary", "UI-08", "UI-09"),
  text("color.brand.onPrimary", "color.brand.dark", "UI-08", "UI-09"),
  // The focus outline is an interface part, so it needs 3 to 1 against what it sits on.
  part("color.text", "color.surface", "UI-07"),
  part("color.brand.onPrimary", "color.brand.primary", "UI-08"),
  // F-050 additions (data-model.md 2.2).
  text("color.link", "color.surface.alt", "UI-06", "UI-12"),
  text("color.text", "color.avatar.background", "UI-01"),
  text("color.text.muted", "color.avatar.background", "UI-01"),
  ...SURFACES.map((surface) => part("color.border", surface, "UI-02", "UI-07", "UI-14")),
  ...SURFACES.map((surface) => part("color.focus.ring", surface, "UI-07", "UI-09")),
  ...MEANING_COLOURS.flatMap((colour) => SURFACES.map((surface) => part(colour, surface, "UI-03", "UI-05"))),
  ...CHART_COLOURS.map((colour) => part(colour, "color.surface", "UI-26", "UI-29")),
  // F-051 (CR-F051-01). The canvas behind every card.
  text("color.text", "color.canvas", "UI-07"),
  text("color.text.muted", "color.canvas", "UI-07"),
  text("color.link", "color.canvas", "UI-06"),
  part("color.focus.ring", "color.canvas", "UI-07"),
  part("color.border", "color.canvas", "UI-07"),
  // Page and section titles in the brand colour.
  text("color.brand.primary", "color.surface", "UI-07"),
  text("color.brand.primary", "color.canvas", "UI-07"),
  // The sidebar: labels, tagline and group titles, hover, the current item's pill and the focus ring on the green.
  text("color.sidebar.text", "color.sidebar.background", "UI-07"),
  text("color.sidebar.muted", "color.sidebar.background", "UI-07"),
  text("color.sidebar.text", "color.sidebar.hover", "UI-07"),
  text("color.sidebar.current.text", "color.sidebar.current.background", "UI-07"),
  part("color.sidebar.current.background", "color.sidebar.background", "UI-07"),
  // The amber action and its hover shade; the table header row; the icon tile.
  text("color.brand.onAccent", "color.brand.accent", "UI-08"),
  text("color.brand.onAccent", "color.brand.accentHover", "UI-08"),
  text("color.text", "color.table.header", "UI-07"),
  text("color.text.muted", "color.table.header", "UI-07"),
  part("color.tile.icon", "color.tile.background", "UI-07"),
  // The selected row, the avatar on the brand tint and the selection bar.
  text("color.text", "color.brand.light", "UI-01", "UI-07"),
  text("color.text.muted", "color.brand.light", "UI-07"),
  text("color.brand.dark", "color.brand.light", "UI-01"),
  part("color.brand.primary", "color.brand.light", "UI-07"),
  part("color.focus.ring", "color.brand.light", "UI-07"),
  // Status chips: their words on their tint.
  text("color.tint.good.text", "color.tint.good.background", "UI-03"),
  text("color.tint.warn.text", "color.tint.warn.background", "UI-03"),
  text("color.tint.bad.text", "color.tint.bad.background", "UI-03"),
  text("color.tint.neutral.text", "color.tint.neutral.background", "UI-03"),
  // The risk grid's counts are large text on the three bands (G3 decision 3).
  part("color.brand.onPrimary", "color.status.good", "UI-29"),
  part("color.brand.onPrimary", "color.status.cooling", "UI-29"),
  part("color.brand.onPrimary", "color.status.risk", "UI-29"),
];

/** Theme colours that are in no pair, and why: each is decoration that carries no information on its own. */
export const PAIRS_LEFT_OUT: ReadonlyArray<{ token: SemanticTokenName; reason: string }> = [
  { token: "color.kind.interaction", reason: "No screen draws it: a kind is shown by its icon tile and its word." },
  { token: "color.kind.commitment", reason: "No screen draws it: a kind is shown by its icon tile and its word." },
  { token: "color.kind.issue", reason: "No screen draws it: a kind is shown by its icon tile and its word." },
  { token: "color.kind.risk", reason: "No screen draws it: a kind is shown by its icon tile and its word." },
  { token: "color.brand.line", reason: "No screen draws it since version 2 removed the bar on the green." },
  { token: "color.sidebar.rule", reason: "A decorative divider inside the sidebar; the groups are also named in words." },
  { token: "color.border.hairline", reason: "Hairlines only divide rows inside a card; inputs and controls use color.border (3 to 1)." },
];
