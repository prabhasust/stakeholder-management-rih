# F-052 follow-up FU-F052-06: the owner's revised palette (9 Dec 2026)

**Ready for review.**

## What the owner asked (Source: product owner in chat, 9 Dec 2026, "Yes, go ahead")

A navy summary strip, one orange primary action and a pale-blue sidebar, the rest calm. Colours change only through
tokens; content, font sizes, weights, component sizes, spacing and layout stay as they are. Orange is kept to the
primary action and small navigation accents. The values and the tokens they map to are in
`design/design-system.md` section 0.5.

## What changed

| File | Change |
|---|---|
| `packages/design-tokens/base.ts` | Light values of 16 base tokens and the card edge shadow (section 0.5) |
| `packages/design-tokens/component-tokens.ts` | Primary button takes the accent, its words and its hover; the top bar takes the card white |
| `apps/web/src/features/shell/components/pages/HomeCounts.tsx` | The Home count card gets the class `theme-card-summary` |
| `apps/web/src/shared/theme-components/theme-components.css` | `theme-card-summary`: navy fill, white numbers, pale labels and dividers (colours only) |
| `packages/design-tokens/token-pairs.ts` | Three new checked pairs: button words on the accent and its hover, strip labels on navy |
| `tests/fixtures/environment-profiles/second-brand.json` | The test brand's accent is now its copper, so its button looks as before; its line and avatar values pass the new pairs |
| Tests | Pinned values and roles updated: `theme-tokens.test.ts`, `contrast.test.ts`, `design-theme.spec.ts`, `theme-v3-look-checks.ts`, `theme-v3-text-roles.spec.ts` |
| `design/design-system.md` | New section 0.5 |
| `test-results/contrast-report.json` | Regenerated |
| `evidence/after/` | 40 pictures retaken (10 key screens, light and dark, 1440 and 390) |

No token name, contract, schema, dependency or service changed. The token contract stays 2.2.0.

## Checks (Observed, 9 Dec 2026, on the laptop while F-018 was building)

| Check | Result |
|---|---|
| Design token tests | 161 of 161 passed |
| `vitest` packages, `tests/contract`, `tests/unit`, `apps/web` (`--maxWorkers=3`) | 5,828 of 5,830 passed; the two failures were the pair order (fixed, then passed) and `record-store-interactions` fault mode, which passed alone (load, DEC-TEST-LOAD-01) |
| Token, contract and unit tests after the fixture change | 1,172 of 1,172 passed |
| Contrast report | 460 rows, 0 failing |
| Lint, type-check, build | passed |
| Browser theme checks (11 files, 2 workers) | 317 passed; 5 failed: 3 were the old expectations (updated), 2 "list not found" passed alone |
| Second brand (4 files) | 327 passed after the fixture change |
| Pictures | 40 retaken; names check 96 screens, 0 problems |

Not run: the whole browser suite and the full picture set (575). They run in the nightly browser run.

## Looked at by the coordinator

Home, light, 1440 and 390: navy strip with white numbers and pale labels, orange "Log an interaction" with dark text,
white top bar, pale-blue sidebar with an orange bar on the current item. Person page, light: orange "Log interaction",
white secondary "Edit". Home, dark: peach primary button, pale-blue strip with dark text (see open item).

## Open items

- **Dark set strip:** pale blue in dark mode, because it shares the brand colour. A dark navy strip needs three new
  tokens, which changes the token and profile contracts (ADR, plan gate). For the owner to decide.
- **Not in the owner's table, left as they are:** the "Ask" button and the product mark (the target shows them
  filled); the quick-action tile icons.
