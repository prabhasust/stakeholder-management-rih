# Test strategy (D07): F-052 Theme version 3

**Stage**: plan | **Date**: 2026-12-08 | All tests run in simulated mode with the synthetic pack, no tenant, no internet
(NFR-002). Every behaviour-changing task writes its test first and records the failing run (P10).

## Levels

| Level | Tool (pinned) | Where |
|---|---|---|
| Unit and contract | Vitest `4.0.15`, ajv `8.17.1` | `packages/design-tokens/*.test.ts`, `tests/unit/`, `tests/contract/` |
| Component | Vitest, Testing Library React `16.3.3`, jsdom `31.0.1` | `apps/web/src/**/*.test.tsx` |
| Browser | Playwright `1.65.1`, `@axe-core/playwright` `4.14.1` | `tests/e2e/` |
| Evidence only (not standing) | Playwright, `tsx` `4.20.6` | `tests/e2e/f052-layout-capture.spec.ts` (env-gated), `scripts/compare-layout.ts` |

## Test sets

| Id | What it proves | Pass | Fail | FR / SC |
|---|---|---|---|---|
| TS-01 | Contracts: the three revised schemas compile with ajv; the token document validates against 2.2.0; a profile with `font.size.body` is refused; a profile with the five new colours is accepted; a contrast report with `required: 7` and `notChecked` validates; an undeclared property is refused in each | all cases as stated | any schema fails to compile, or any case is accepted or refused the other way | FR-007, FR-018, FR-027 |
| TS-02 | Token values: every token of `data-model.md` §1 has its light and dark value; every contrast value of an existing token equals the base commit's; type sizes; `font.family.display` has no serif family; `isSafeTokenValue("font.size.body", …)` is false | all equal | any value differs | FR-001 to FR-003, FR-007, FR-010, FR-027; SC-003 |
| TS-03 | Version 2 value check (standing): lists (a) and (b) of `data-model.md` §5; a planted v2 value in each set fails and names role and set | passes on the F-052 tokens; fails on each plant | passes with a plant, or fails on the clean tokens | FR-007; Story 3 sc. 6 |
| TS-04 | Contrast report: every pair of `data-model.md` §4 in 3 sets × 2 densities; contrast-set text ≥ 7; `notChecked` holds the listed pairs with reasons; the second-brand profile passes; a planted failing pair makes `npm run tokens:contrast` exit non-zero | 0 failing rows; exit 0; plant exits non-zero | any row fails, or a plant passes | FR-008 to FR-010, FR-015, FR-018; SC-003 |
| TS-05 | Apply step and resolver: `resolveColour` gives the bar the profile's accent when only the accent is set, the bar override when both are set, and the package value otherwise; `apply-tokens.ts` and `contrast.ts` give the same colour for the same input; `font.size.body` in a profile is not applied | the three cases and the equality hold | any differs | FR-005, FR-010, FR-015, FR-027 |
| TS-06 | Layout comparison (evidence): `before.json` captured before any style change; `after.json` at the end; `compare-layout.ts` reports 0 px for every declared size and every line box on every FR-013 route at 1440 × 900, 1024 × 768 and 390 × 844; content-sized differences are listed, not failed; no page zoom or interface scale | 0 failing differences | any declared size or line box differs | FR-004, FR-011, FR-021; SC-002; Story 2 |
| TS-07 | Shell: sidebar and rail colours, current item (`aria-current`, weight 500, bar colour, 3 × 15 px), More panel current item, bottom bar on Home with `aria-current` and none current elsewhere, 12 px item text, group headings 11 px; F-010 colour-signal test at weight 500 | all as stated | any differs | FR-005, FR-012; Story 1 sc. 7 |
| TS-08 | Automated look checks V3-A to V3-E (`contracts/theme-v3-ui.md` §6) over every route; each plant (serif title, wrong sidebar, dark label, hidden pill) fails and names the route | clean run passes on every route; each plant fails | otherwise | FR-002, FR-005, FR-006, FR-021, FR-022; SC-001; Story 1 sc. 6, 10, 11 |
| TS-09 | Text roles on Home, the stakeholder list with its panel, the person page and a form: computed size, weight, colour per `theme-v3-ui.md` §2 for each kind (page title, section heading, body, nav item, table cell and header, metadata, KPI, chip, row title, record name and its `h1` line); secondary text on a tint is `#596779`; form inputs 16 px at 390 × 844 and 12 px at 1440 × 900 | every value equal | any differs | FR-001, FR-003, FR-008, FR-026; Story 1 sc. 1 to 5, 9, 12, 13; SC-011 |
| TS-10 | Screen list: `design-screens.ts` holds every screen and state of FR-013 (sign-in states, shell pages, register, interactions, Ask pane, style guide, proving pages); `scripts/list-routes.ts` fails when one is missing | list complete; script passes | a screen is missing | FR-013 |
| TS-11 | Accessibility on every route: axe (WCAG 2.1 AA) with 0 violations, keyboard walk-through, names and announcements, visible focus, reduced motion, 200% zoom and 320 CSS px with no loss and no horizontal scroll for reading, forced colours (current item, selected row, status pills readable) | 0 violations; each walk passes | any violation or loss | FR-019, NFR-001; SC-007; Story 4 sc. 2 |
| TS-12 | Brand switch (`npm run test:e2e:second-brand`): primary button, links, focus ring and bar take the second brand; headings stay `color.text.heading`; product mark placeholder; V3 checks pass with resolved values | as stated | otherwise | FR-015; SC-009; Story 5 sc. 3 |
| TS-13 | Token-use check, fail mode: 0 literal colours, lengths, durations, weights or font families outside the token package and `shared/theme/`; a planted `font-weight: 600` and a planted `font-family: Georgia` fail it | 0 findings; plants fail | otherwise | FR-014; SC-008; Story 5 sc. 1, 2 |
| TS-14 | Merged behaviour unchanged: `npm test` and `npm run test:e2e` pass; the test diff against `0f299759` changes only look assertions, each listed in `implementation-notes.md` with CR-F052-01 D; no new `.skip`, `.fixme` or `test.only` in an existing test | all pass; list complete; 0 new skips | any behaviour, data, access or word assertion changed, or a skip added | FR-017, FR-023; SC-006, SC-010 |
| TS-15 | Screenshots and review: phase-1 set (FR-024) and the after set: 6 per FR-013 screen; `side-by-side.md` places each beside the nearest target panel with items T1 to T8; `scripts/check-evidence-names.ts` finds 100% of visible person names in the cast | counts equal; 100% cast | a screen is short of 6, or a name is not in the cast | FR-020, FR-024, FR-025; SC-004; Story 4 sc. 1, 6, 7 |
| TS-16 | Bundle size and the no-font-file check run in `npm test` and pass | pass | fail | FR-002, FR-023; A-06 |
| TS-17 | `design/design-system.md` at version 3: no "serif", "amber", "mint" or "deep green" instruction in sections 1 to 13, section 1 names the version 3 target, section 4 states 768 and 1200 px | grep finds none; names present | otherwise | FR-016; Story 5 sc. 5 |

TS-06 and TS-15 are evidence for G5, not standing tests (FR-021). TS-06's spec is skipped unless `F052_LAYOUT` is set, so it is
a new, gated spec, not an existing test being skipped (FR-023).

## What is not tested here, and why

- Speed: no dedicated speed run or load test (FR-023; owner 8 Dec 2026; WVR-PERF-01). Budgets are measured in the end-to-end
  pass before F-036.
- Access rules, AI and report security: unchanged by F-052 and proved by their owning features against real services in
  sandbox mode (P18). F-052's mocks are early warning only.
- Power BI and Teams tab themes: their own features (spec "Out of scope").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
| `package.json` | pinned versions and scripts | see G3 pack |
