// The foreground and background token pairs the shell uses, and the contrast each needs (F-010 FR-019;
// data-model.md 2.3; WCAG 2.1 AA): text needs 4.5 to 1; large text and interface parts need 3 to 1.
import type { TokenName } from "./tokens";

export type PairKind = "text" | "large-text-or-interface";

export interface TokenPair {
  foreground: TokenName;
  background: TokenName;
  kind: PairKind;
}

export const REQUIRED_RATIO: Record<PairKind, number> = { text: 4.5, "large-text-or-interface": 3 };

export const TOKEN_PAIRS: readonly TokenPair[] = [
  { foreground: "color.text", background: "color.surface", kind: "text" },
  { foreground: "color.text", background: "color.surface.alt", kind: "text" },
  { foreground: "color.text.muted", background: "color.surface", kind: "text" },
  { foreground: "color.text.muted", background: "color.surface.alt", kind: "text" },
  { foreground: "color.link", background: "color.surface", kind: "text" },
  { foreground: "color.brand.onPrimary", background: "color.brand.primary", kind: "text" },
  { foreground: "color.brand.onPrimary", background: "color.brand.dark", kind: "text" },
  // The focus outline is an interface part, so it needs 3 to 1 against what it sits on.
  { foreground: "color.text", background: "color.surface", kind: "large-text-or-interface" },
  { foreground: "color.brand.onPrimary", background: "color.brand.primary", kind: "large-text-or-interface" },
];
