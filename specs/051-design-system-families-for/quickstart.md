# Quickstart: validate F-051 (simulated mode)

**Prerequisites**: Node.js 24.18.0 and npm 11.16.0; `npm ci`; `npx playwright install`. No tenant and no internet.

## Phase 1 (Story 0) — then stop for the coordinator's screenshot review

| Step | Command | Expected |
|---|---|---|
| 1 | `npm test -- tests/contract/families-contracts.test.ts` | Story 0 contracts parse; refusal cases pass (TS-01) |
| 2 | `npm run generate && npm run validate && npm run reconcile` | Pack with `FAM-HOME-*`, `FAM-HDRCTL-1`; two runs identical (TS-21) |
| 3 | `npm run tokens:contrast` | 0 failing pairs, new pairs listed (TS-03) |
| 4 | `npm run lint && npm run type-check && npm test` | Token-use 0 literals; unit and component suites pass (TS-02, TS-04 to TS-08, TS-10) |
| 5 | `npm run test:e2e -- design-shell-refresh.spec.ts design-home.spec.ts design-story0-screens.spec.ts` | Header, Home and 12 after-screenshots; `evidence/visible-changes.md` written (TS-02, TS-05, TS-08, TS-09) |
| 6 | `npm run test:e2e:second-brand` | Mark and name change with the brand (TS-05) |
| 7 | `npm run test:e2e` | Every merged behaviour suite passes (TS-10) |

**Stop.** The coordinator compares each after-image with F-050's before and after images and checks V1 to V9 (`contracts/families-ui.md` §2.9).

## Phases 2 and 3

| Step | Command | Expected |
|---|---|---|
| 8 | `npm test` | Families, command bar, Ask pane frame, pack tests pass (TS-11 to TS-14, TS-21) |
| 9 | `npm run test:e2e -- design-work-record.spec.ts design-social-feed.spec.ts design-command-bar.spec.ts design-trust-surfaces.spec.ts design-style-guide-families.spec.ts` | Answer-key equality (TS-11 to TS-16) |
| 10 | `npm run test:perf:themed` | 95% ≤ 3 s; LCP, INP, CLS reported (TS-18) |
| 11 | `npm run test:e2e:mode-live` | Style guide not reachable in live mode (F-050 rule) |
| 12 | `npm run probe` | Access probe passes with the drawer read (TS-20) |
| 13 | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` | No secret; `not run` with the reason if gitleaks is absent |

## Sandbox (run by a person, not the agent)

Optional for F-051: no connector changes. A person may open the shell against the UST tenant to confirm the drawer read behaves as in simulated mode (mock access rules are early warning only).
