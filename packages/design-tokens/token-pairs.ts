// The foreground and background token pairs the screens use, and the contrast each needs (F-010 FR-019; F-050 FR-006;
// F-052 data-model.md section 4; WCAG 2.1 AA): text needs 4.5 to 1 (7 to 1 in the contrast set); interface parts need
// 3 to 1. Each pair says which primitives and patterns draw it (`usedBy`, ids of contracts/design-system-ui.md), so the
// report shows what a failing pair would break. A pair no one draws is not checked; PAIRS_NOT_CHECKED says why.
import type { SemanticTokenName, TokenSetName } from "./tokens";

export type PairKind = "text" | "large-text-or-interface";

export interface TokenPair {
  foreground: SemanticTokenName;
  background: SemanticTokenName;
  kind: PairKind;
  usedBy: readonly string[];
  /** The value sets that draw the pair. Left out when every set does. */
  sets?: readonly TokenSetName[];
}

export const REQUIRED_RATIO: Record<PairKind, number> = { text: 4.5, "large-text-or-interface": 3 };

/** The high contrast set holds text to the enhanced level (F-052 FR-010). */
export const CONTRAST_SET_TEXT_RATIO = 7;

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
  // F-010's first pairs, in their order.
  text("color.text", "color.surface", "UI-07", "UI-10", "UI-11"),
  text("color.text", "color.surface.alt", "UI-07", "UI-12"),
  text("color.text.muted", "color.surface", "UI-07", "UI-14"),
  text("color.link", "color.surface", "UI-06", "UI-07"),
  text("color.brand.onPrimary", "color.brand.primary", "UI-08", "UI-09"),
  text("color.brand.onPrimary", "color.brand.dark", "UI-08", "UI-09"),
  part("color.text", "color.surface", "UI-07"),
  part("color.brand.onPrimary", "color.brand.primary", "UI-08"),

  // The primary action is the orange accent with dark navy words, and its hover (owner palette, FU-F052-06).
  text("color.brand.onAccent", "color.brand.accent", "UI-08", "UI-09"),
  text("color.brand.onAccent", "color.brand.accentHover", "UI-08", "UI-09"),
  // The navy summary strip on Home: white numbers (onPrimary on primary, above) and pale labels.
  text("color.brand.line", "color.brand.primary", "UI-01"),

  // Body and heading text on every ground it is drawn on. Muted text is on the card and the canvas only.
  ...(["color.canvas", "color.table.header", "color.brand.light", "color.avatar.background"] as const).map((ground) => text("color.text", ground, "UI-01", "UI-07")),
  ...([...SURFACES, "color.canvas", "color.table.header", "color.brand.light", "color.avatar.background"] as const).map((ground) =>
    text("color.text.heading", ground, "UI-01", "UI-07")),
  text("color.text.muted", "color.canvas", "UI-07"),
  text("color.link", "color.surface.alt", "UI-06", "UI-12"),
  text("color.link", "color.canvas", "UI-06"),
  // The error words under a field and above a form.
  text("color.status.risk", "color.surface", "UI-07"),
  text("color.status.risk", "color.canvas", "UI-07"),

  // Control edges and the focus ring are interface parts, so they need 3 to 1 against what they sit on.
  ...([...SURFACES, "color.canvas"] as const).map((ground) => part("color.border", ground, "UI-02", "UI-07", "UI-14")),
  // In the sidebar the ring takes the sidebar's words colour (shell.css), checked by the sidebar text pair below.
  ...([...SURFACES, "color.canvas", "color.brand.light"] as const).map((ground) =>
    part("color.focus.ring", ground, "UI-07", "UI-09")),

  // The sidebar: labels, secondary text, hover, the current item and its bar. The product mark's letter, edge and
  // focus ring take the sidebar text colour, so the first pair checks them too.
  text("color.sidebar.text", "color.sidebar.background", "UI-07"),
  text("color.sidebar.muted", "color.sidebar.background", "UI-07"),
  text("color.sidebar.text", "color.sidebar.hover", "UI-07"),
  text("color.sidebar.current.text", "color.sidebar.current.background", "UI-07"),
  part("color.sidebar.current.bar", "color.sidebar.current.background", "UI-07"),
  { ...part("color.sidebar.current.bar", "color.sidebar.background", "UI-07"), sets: ["dark"] },

  // The selected row and pill, the avatar on the brand tint, and the icon tile.
  text("color.brand.primary", "color.brand.light", "UI-07"),
  text("color.brand.dark", "color.brand.light", "UI-01"),
  part("color.brand.primary", "color.brand.light", "UI-07"),
  part("color.tile.icon", "color.tile.background", "UI-07"),

  // Status chips: their words on their tint.
  text("color.tint.good.text", "color.tint.good.background", "UI-03"),
  text("color.tint.warn.text", "color.tint.warn.background", "UI-03"),
  text("color.tint.bad.text", "color.tint.bad.background", "UI-03"),
  text("color.tint.neutral.text", "color.tint.neutral.background", "UI-03"),

  // Meaning colours on a card, and on the unfilled part of a progress bar.
  ...MEANING_COLOURS.flatMap((colour) => SURFACES.map((surface) => part(colour, surface, "UI-03", "UI-05"))),
  ...(["color.status.good", "color.status.cooling", "color.status.steady"] as const).map((colour) => part(colour, "color.progress.track", "UI-29")),

  ...CHART_COLOURS.map((colour) => part(colour, "color.surface", "UI-26", "UI-29")),
];

export interface PairNotChecked {
  foreground: SemanticTokenName;
  background: SemanticTokenName;
  /** The one set the pair is left out of, when the other sets check it. */
  set?: TokenSetName;
  reason: "decorative" | "not-drawn" | "disabled-exempt";
  note: string;
}

const notDrawn = (foreground: SemanticTokenName, note: string, background: SemanticTokenName = "color.surface"): PairNotChecked =>
  ({ foreground, background, reason: "not-drawn", note });
const decorative = (foreground: SemanticTokenName, background: SemanticTokenName, note: string): PairNotChecked =>
  ({ foreground, background, reason: "decorative", note });

const KIND_NOTE = "No screen draws it: a kind is shown by its icon tile and its word.";
// The two roles stay in the published token contract; the risk matrix is drawn on the status chips' tints.
const BAND_NOTE = "No screen draws it: the risk matrix cells are tinted and use the tint text colours.";

/** Every pair left out of the report, and why. The report carries this list, so a reviewer sees what was not checked. */
export const PAIRS_NOT_CHECKED: readonly PairNotChecked[] = [
  decorative("color.border.hairline", "color.surface", "Card borders and dividers: the card is also a white surface on the canvas."),
  decorative("color.border.hairline", "color.canvas", "Card borders and dividers: the card is also a white surface on the canvas."),
  decorative("color.sidebar.rule", "color.sidebar.background", "A divider inside the sidebar: the groups are also named in words."),
  decorative("color.sidebar.current.background", "color.sidebar.background",
    "The current item's pale fill: its bar, its weight and aria-current identify it (FR-005)."),
  notDrawn("color.focus.ring", "The ring is drawn 2px outside the item, on the sidebar background.", "color.sidebar.current.background"),
  { ...notDrawn("color.sidebar.current.bar", "The bar lies wholly on the current item's fill.", "color.sidebar.background"), set: "contrast" },
  { ...notDrawn("color.sidebar.current.bar", "The bar lies wholly on the current item's fill.", "color.sidebar.background"), set: "light" },
  notDrawn("color.status.risk", "Error text sits on cards and the canvas only; a browser test checks this.", "color.surface.alt"),
  notDrawn("color.band.ink", BAND_NOTE, "color.status.good"),
  notDrawn("color.band.ink.risk", BAND_NOTE, "color.status.risk"),
  notDrawn("color.kind.interaction", KIND_NOTE),
  notDrawn("color.kind.commitment", KIND_NOTE),
  notDrawn("color.kind.issue", KIND_NOTE),
  notDrawn("color.kind.risk", KIND_NOTE),
  {
    foreground: "color.text", background: "color.surface", reason: "disabled-exempt",
    note: "A disabled control is drawn at 0.7 opacity over any pair: WCAG 2.1 1.4.3 exempts inactive controls.",
  },
];
