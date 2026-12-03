# Design tokens (F-010)

The FS §9.2 design tokens, in one place, for the web app now and the Power BI theme later (F-027).

## What is here

| File | What it holds |
|---|---|
| `tokens.ts` | The 19 token names and three value sets: `light` (default), `dark` and `contrast` (the Teams themes). `isSafeTokenValue` says which value a profile may set for each token |
| `token-pairs.ts` | The foreground and background pairs the shell uses, and the contrast each needs (4.5 to 1 for text, 3 to 1 for large text and interface parts) |
| `contrast.ts` | `contrastRatio` (WCAG 2.1, rounded down to two decimals) and `buildContrastReport` |
| `write-contrast-report.ts` | `npm run tokens:contrast`: writes `test-results/contrast-report.json`; exits non-zero when any pair fails |

## Every value is a placeholder

Each token has `placeholder: true`. The colours are neutral greys and one blue-grey accent. None is taken from
any organisation's brand (FS §9.1 caution 1). The client's real values are set later, as profile settings under
`shell.theme`, and checked with `npm run tokens:contrast -- --profile <file>`. A brand change needs no code change.

## How a value reaches the page

`apps/web/src/shared/theme/apply-tokens.ts` merges the package set for the theme with the profile's overrides and
sets one CSS custom property per token (`color.brand.primary` becomes `--color-brand-primary`). A profile value is
set only if `isSafeTokenValue` accepts it, so a value can never carry CSS (threat T-08). Screens and stylesheets use
`var(--color-...)` and never a colour of their own.

## Changing a value

1. Change it in `tokens.ts` (or in a profile's `shell.theme`).
2. Run `npm run tokens:contrast`. A pair that fails is shown with its ratio.
3. Do not keep a value that fails: pick another until the report says `allPass: true`.
