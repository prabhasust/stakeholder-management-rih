// Puts the design tokens on the page as CSS custom properties (F-010 FR-017; F-050 FR-002, FR-005; threat T-01, T-08).
// The package set for the theme is merged with the profile's overrides, and each value is set with
// `style.setProperty`, never by building CSS text. A profile value is set only if it passes `isSafeTokenValue`;
// a value that fails is left out and the package value stays, so a profile can never inject CSS.
// Three kinds of property are written: every semantic token, then every component token (the value of the semantic
// token it refers to, override included). A base token is never written: no screen may read one.
import {
  COMPONENT_TOKENS,
  DESIGN_TOKENS,
  isSafeTokenValue,
  SEMANTIC_TOKEN_NAMES,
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
  const valueOf = (token: (typeof SEMANTIC_TOKEN_NAMES)[number]): string => {
    const override = setOverrides[token];
    return override !== undefined && isSafeTokenValue(token, override) ? override : DESIGN_TOKENS.sets[setName][token].value;
  };
  for (const token of SEMANTIC_TOKEN_NAMES) target.style.setProperty(cssVariableName(token), valueOf(token));
  for (const [name, { ref }] of Object.entries(COMPONENT_TOKENS)) target.style.setProperty(cssVariableName(name), valueOf(ref));
}
