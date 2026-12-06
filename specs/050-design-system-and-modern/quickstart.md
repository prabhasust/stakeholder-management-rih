# Quickstart: validate F-050 in simulated mode

Prerequisites: Node.js 24.18.0, npm 11.16.0, `npm ci` done; no tenant, no internet. Contracts: `contracts/`; data:
`data-model.md`; tests: `test-strategy.md`.

| Step | Command | Expected outcome |
|---|---|---|
| 1. Contracts | `npm test -- tests/contract/design-system-contracts.test.ts` | All parse, every `$ref` resolves, refusal cases refused (TS-01) |
| 2. Pack | `npm run generate && npm run validate && npm run reconcile` | Pack 2.7.0; `style-guide-sample.json` and `design-system-answer-key.json` written; a second `npm run generate` gives identical hashes (TS-12) |
| 3. Contrast | `npm run tokens:contrast` | Exit 0; `test-results/contrast-report.json` has `allPass: true`, rows for 3 sets × 2 densities, each with `usedBy` (TS-03) |
| 4. Token use | `npm run lint` | 0 token-use findings (TS-04) |
| 5. Unit, contract, system | `npm test` | All pass, including F-010, F-013, F-014 suites (TS-17) |
| 6. Start | `npm run start:local` | Web app, backend and mocks start; `GET /api/v1/register/people/{id}?view=card` answers for a seeded user (TS-07) |
| 7. Probe | `npm run probe` | 0 leaks, card view included (TS-07) |
| 8. Browser suites | `npm run test:e2e` | Themed screens, style guide, motion, density, accessibility pass (TS-08 to TS-11, TS-13, TS-14, TS-16, TS-18) |
| 9. Modes | `npm run test:e2e:mode-live`, `:mode-missing`, `:mode-unrecognised`, `:mode-sandbox` | Style guide not found except in sandbox (and simulated) (TS-15) |
| 10. Brand switch | `npm run test:e2e:second-brand` | Every themed screen takes the second profile's colours (TS-19) |
| 11. Performance | `npm run test:perf:themed`; `npm test -- tests/performance/bundle-size.test.ts` | 95 % ≤ 3 s; LCP, INP, CLS reported; first load ≤ 173,532 bytes gzip (TS-20) |
| 12. Look | Open `https://localhost:<web port>/design-system` signed in as any seeded user | Every token, primitive and pattern, with set, density and build-state controls and the SIMULATED DATA tag |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/plan.md` | this plan | see G3 pack |
| `package.json` scripts | as in repo at `50ae1a1` | see git `50ae1a1` |
