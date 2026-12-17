// Puts the design tokens on the page as CSS custom properties (F-010 FR-017; F-050 FR-002, FR-005; threat T-01, T-08).
// The package set for the theme is merged with the profile's overrides, and each value is set with
// `style.setProperty`, never by building CSS text. `resolveColour` takes a profile value only if it passes
// `isSafeTokenValue`; a value that fails is left out and the package value stays, so a profile can never inject CSS.
// Three kinds of property are written: every semantic token, then every component token (the value of the semantic
// token it refers to, override included). A base token is never written: no screen may read one.
// The two files this needs, not the package index: the index also brings the contrast pairs, which are built by
// function calls the bundler keeps, into the first load (owner, 16 Dec 2026: "trim the first load").
import { COMPONENT_TOKENS } from "../../../../../packages/design-tokens/component-tokens";
import {
  resolveColour,
  SEMANTIC_TOKEN_NAMES,
  type TokenOverrides,
  type TokenSetName,
} from "../../../../../packages/design-tokens/tokens";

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
  const valueOf = (token: (typeof SEMANTIC_TOKEN_NAMES)[number]): string => resolveColour(setName, token, overrides);
  for (const token of SEMANTIC_TOKEN_NAMES) target.style.setProperty(cssVariableName(token), valueOf(token));
  for (const [name, { ref }] of Object.entries(COMPONENT_TOKENS)) target.style.setProperty(cssVariableName(name), valueOf(ref));
  // The product name takes the sidebar's own text colour, so it can be read on any sidebar: the owner's dark navy
  // (design-system.md 0.9) or a profile's own (WCAG 1.4.3). The heading colour suits white cards only.
  target.style.setProperty("--color-sidebar-product-name", valueOf("color.sidebar.text"));
}
