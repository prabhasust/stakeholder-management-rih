// WCAG 2.1 contrast checks for the token pairs, and the report of them (F-010 FR-019, NFR-UX-03, SC-005).
// The report is the evidence that a brand change, made as profile settings, still meets AA. It is built from the
// package values with any profile overrides applied, so a client's colours are checked before they go live.
import { CONTRAST_SET_TEXT_RATIO, PAIRS_NOT_CHECKED, REQUIRED_RATIO, TOKEN_PAIRS, type PairKind, type PairNotChecked } from "./token-pairs";
import { DESIGN_TOKENS, TOKEN_SET_NAMES, resolveColour, type SemanticTokenName as TokenName, type TokenOverrides, type TokenSetName } from "./tokens";

/** Both densities are checked: density changes sizes, not colours, so a row is the same in each (FR-006, FR-008). */
export const DENSITIES = ["comfortable", "compact"] as const;
export type Density = (typeof DENSITIES)[number];

/** The relative luminance of a `#RRGGBB` colour (WCAG 2.1 definition). */
function relativeLuminance(hex: string): number {
  const channel = (start: number): number => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** The contrast ratio of two colours, from 1 to 21, rounded DOWN to two decimals so rounding never lets a pair pass. */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  const exact = (lighter + 0.05) / (darker + 0.05);
  return Math.floor(exact * 100 + 1e-9) / 100;
}

export interface ContrastRow {
  set: TokenSetName;
  density: Density;
  foreground: TokenName;
  background: TokenName;
  kind: PairKind;
  ratio: number;
  required: number;
  passes: boolean;
  /** The ids of design-system-ui.md that draw this pair. */
  usedBy: string[];
}

export interface ContrastReport {
  generatedFrom: { tokenSetVersion: string; schemaVersion: "1.2.0"; profileId: string | null };
  rows: ContrastRow[];
  /** The pairs the report leaves out, with the reason (F-052 FR-018). */
  notChecked: PairNotChecked[];
  buttonBackgroundToken: "color.brand.primary" | "color.brand.dark";
  allPass: boolean;
}

export interface ContrastReportOptions {
  /** The profile the overrides came from; null when only package values were checked. */
  profileId: string | null;
  overrides?: Partial<Record<TokenSetName, TokenOverrides>>;
}

/** The ratio a pair must reach in one set. */
function requiredRatio(kind: PairKind, set: TokenSetName): number {
  return kind === "text" && set === "contrast" ? CONTRAST_SET_TEXT_RATIO : REQUIRED_RATIO[kind];
}

export function buildContrastReport(options: ContrastReportOptions): ContrastReport {
  const overrides = options.overrides ?? {};
  const colourOf = (set: TokenSetName, name: TokenName): string => resolveColour(set, name, overrides);
  const rows: ContrastRow[] = [];
  for (const set of TOKEN_SET_NAMES) {
    for (const pair of TOKEN_PAIRS.filter((candidate) => candidate.sets?.includes(set) ?? true)) {
      const ratio = contrastRatio(colourOf(set, pair.foreground), colourOf(set, pair.background));
      const required = requiredRatio(pair.kind, set);
      for (const density of DENSITIES) {
        rows.push({ set, density, foreground: pair.foreground, background: pair.background, kind: pair.kind, ratio, required, passes: ratio >= required, usedBy: [...pair.usedBy] });
      }
    }
  }
  // FR-019: buttons use the brand colour unless white text on it fails, and then the darker brand colour.
  const whiteOnPrimary = contrastRatio("#FFFFFF", colourOf("light", "color.brand.primary"));
  return {
    generatedFrom: { tokenSetVersion: DESIGN_TOKENS.tokenSetVersion, schemaVersion: "1.2.0", profileId: options.profileId },
    rows,
    notChecked: [...PAIRS_NOT_CHECKED],
    buttonBackgroundToken: whiteOnPrimary >= REQUIRED_RATIO.text ? "color.brand.primary" : "color.brand.dark",
    allPass: rows.every((row) => row.passes),
  };
}
