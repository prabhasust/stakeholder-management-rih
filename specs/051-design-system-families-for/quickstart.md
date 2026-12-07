# Quickstart: validate F-051 (simulated mode)

**Prerequisites**: Node.js 24.18.0 and npm 11.16.0; `npm ci`; `npx playwright install`. No tenant and no internet. Open `design/target.html` in a browser: it is the picture every screen must match.

## Phase 1 (tokens, shell, components, sign-in, Home, list, person page) — then stop for the coordinator's screenshot review

| Step | Command | Expected |
|---|---|---|
| 1 | `npm test -- tests/contract/families-contracts.test.ts` | Both new schemas compile; one bad case per kind refused; count-door operation validated (TS-01) |
| 2 | `npm run generate && npm run validate && npm run reconcile` | Pack with `FAM-HOME-*`, `FAM-HDRCTL-1`, `FAM-ORGTYPE-*`; two runs identical (TS-21) |
| 3 | `npm run tokens:contrast` | 0 failing pairs, new pairs listed (TS-03) |
| 4 | `npm run lint && npm run type-check && npm test` | Token-use 0 literals; unit, component and count-door suites pass (TS-02, TS-04 to TS-09, TS-22) |
| 5 | `npm run test:e2e -- design-theme.spec.ts design-shell-theme.spec.ts design-home.spec.ts design-screenshots.spec.ts` | Sidebar, header, cards, Home, charts; phase-1 screenshots and `evidence/phase1/side-by-side.md` written (TS-02, TS-05 to TS-10) |
| 6 | `npm run test:e2e:second-brand` | Sidebar, accent line, mark and name change with the brand (TS-05) |
| 7 | `npm run test:e2e` | Every merged behaviour suite passes (TS-22) |

**Stop.** The coordinator compares each phase-1 screenshot with panels 1 to 3 of `design/target.html` and checks items S, H, C, B, K, T and F (`contracts/families-ui.md` §7).

## Phase 2 (every other screen, proof)

| Step | Command | Expected |
|---|---|---|
| 8 | `npm test` | Every screen's component tests, style-guide sample and pack tests pass (TS-11 to TS-14, TS-21) |
| 9 | `npm run test:e2e -- design-register-theme.spec.ts design-style-guide-theme.spec.ts design-theme-checks.spec.ts` | Route-list checks of FR-057 pass on every route (TS-12, TS-13, TS-15) |
| 10 | `npm run test:perf:themed` | 95% ≤ 3 s; LCP, INP, CLS reported (TS-18) |
| 11 | `npm run test:e2e:mode-live` | Style guide not reachable in live mode (F-050 rule) |
| 12 | `npm run probe` | Access probe passes with the count door (TS-20) |
| 13 | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` | No secret; `not run` with the reason if gitleaks is absent |

## Sandbox (run by a person, not the agent)

Needed for one thing: a person opens the shell against the UST tenant to confirm the count read gives the same counts as simulated mode for a user with limited access (mock access rules are early warning only).
