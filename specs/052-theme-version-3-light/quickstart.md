# Quickstart: validate F-052 theme version 3

Run from the repository root, in simulated mode, with no tenant and no internet. Expected outcomes refer to
`test-strategy.md` (TS-…) and `contracts/theme-v3-ui.md`.

## Prerequisites

Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`); `npm ci`; the synthetic pack (`npm run generate`,
`npm run validate`).

## Steps

1. **Screen list, then layout before** (plan tasks 1 to 3, before any style change):
   `npm test -- tests/unit/design-screen-list.test.ts` passes, then
   `F052_LAYOUT=before npx playwright test --config tests/e2e/playwright.config.ts f052-layout-capture.spec.ts`
   → `specs/052-theme-version-3-light/evidence/layout/before.json` exists, one entry per route × viewport.
2. **Contracts and tokens**: `npm test -- tests/contract/theme-v3-contracts.test.ts packages/design-tokens`
   → TS-01 to TS-03 and TS-05 pass.
3. **Contrast report**: `npm run tokens:contrast`, then
   `npm run tokens:contrast -- --profile tests/fixtures/environment-profiles/second-brand.json`
   → `test-results/contrast-report.json` has `allPass: true`, `required` 7 on contrast-set text rows, and a `notChecked` list (TS-04).
4. **Profile refusal**: `npx tsx scripts/check-profile.ts <a copy of simulated.json with "font.size.body": "14px">` → refused
   (TS-01, Story 5 sc. 4).
5. **Start and look**: `npm run start:local`, sign in as a seeded user, open Home, the stakeholder list (select a row), a person
   page; compare with `design/target.html` panels 1 to 6 and 4b (items T1 to T8 of `contracts/theme-v3-ui.md` §7).
6. **Browser suites**: `npm run test:e2e` → every suite passes, including the V3 checks (TS-08) and accessibility (TS-11).
   `npm run test:e2e:second-brand` → TS-12.
7. **Layout after and compare**: `F052_LAYOUT=after npx playwright test --config tests/e2e/playwright.config.ts f052-layout-capture.spec.ts`
   then `npx tsx scripts/compare-layout.ts specs/052-theme-version-3-light/evidence/layout` → `compare.md` shows 0 failing
   differences (TS-06).
8. **Screenshots**: `THEME_V3_SHOTS=after npx playwright test --config tests/e2e/playwright.config.ts theme-v3-screenshots.spec.ts`
   → 6 PNGs per FR-013 screen in `evidence/after/`; `npx tsx scripts/check-evidence-names.ts` → 100% cast (TS-15).
9. **Design file**: `grep -niE "serif|amber|mint|deep green" design/design-system.md` → no instruction to use them (TS-17).
10. **The five checks**: `npm run build`, `npm test -- --maxWorkers=3`, `npm run lint`, `npm run type-check`,
    `npx vitest run tests/security/foundation-scan.test.ts` (gitleaks is run by a person).

No speed test is run (FR-023).
