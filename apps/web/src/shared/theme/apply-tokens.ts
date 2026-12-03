// Puts the design tokens on the page as CSS custom properties (F-010 FR-017; threat T-08).
// The package set for the theme is merged with the profile's overrides, and each value is set with
// `style.setProperty`, never by building CSS text. A profile value is set only if it passes `isSafeTokenValue`;
// a value that fails is left out and the package value stays, so a profile can never inject CSS.
import {
  DESIGN_TOKENS,
  isSafeTokenValue,
  TOKEN_NAMES,
  type TokenOverrides,
  type TokenSetName,
} from "../../../../../packages/design-tokens";

/** `color.brand.primary` becomes `--color-brand-primary`. */
export function cssVariableName(token: string): string {
  return `--${token.replaceAll(".", "-")}`;
}

/** Sets every token of one value set on `target`, with the profile's overrides for that set on top. */
export function applyTokens(
  setName: TokenSetName,
  overrides: Partial<Record<TokenSetName, TokenOverrides>>,
  target: HTMLElement = document.documentElement,
): void {
  const setOverrides = overrides[setName] ?? {};
  for (const token of TOKEN_NAMES) {
    const override = setOverrides[token];
    const value = override !== undefined && isSafeTokenValue(token, override) ? override : DESIGN_TOKENS.sets[setName][token].value;
    target.style.setProperty(cssVariableName(token), value);
  }
}
