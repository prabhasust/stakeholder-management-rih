# Quickstart: validate the role lens (F-015)

Simulated mode only: no tenant, no internet, synthetic data only. Commands are those of `package.json` on the base
(`b97e7df`, merged into this branch as `9c46ed07`); the new script is marked.

## Prerequisites

1. Node.js `24.18.0`, npm `11.16.0`; `npm ci`.
2. The feature branch holds pack 2.25.0: `npm run generate`, `npm run validate`,
   `npm run reconcile` all pass.

## Scenarios

| # | Run | Expected outcome | Proves |
|---|---|---|---|
| Q1 | `npm test -- tests/contract/role-lens-bff-contract.test.ts` | the contract and CR deltas parse; every `$ref` resolves | P5 |
| Q2 | `npm test -- tests/system/role-lens-answer-key.test.ts` | every seeded user × surface × role choice equals `role-lens-answer-key.json` | SC-001, SC-002 |
| Q3 | `npm test -- tests/system/role-suggestion-save.test.ts tests/system/role-lens-confirm.test.ts` | links, role sources, outcomes and refusal sentences equal the key | SC-003, SC-004 |
| Q4 | `npm test -- tests/system/role-lens-coverage.test.ts` | passes; its fixture door with no marker and its fixture page without the lens fail, each named | SC-005 |
| Q5 | `npm test -- tests/unit/role-lens-pack.test.ts` | two builds identical; all FR-018 cases with key entries; split 7/6/3/4 | SC-008 |
| Q6 | `npm test -- tests/system/role-lens-faults.test.ts tests/system/role-lens-served.test.ts` | five faults, data class filter, request id pass; each door reached through the start path | SC-009 |
| Q7 | `npm run probe` | every new door and lens variant passes the access probe | FR-010 |
| Q8 | `npm run start:local`, sign in as the seeded user `network-cleared`, open a multi-role person's page (answer key `RL-TWO-ROLES-MEETING`), choose "Regulator" | the Summary lists, tiles and Interactions tab narrow; "Showing records where someone was Regulator"; W-07 shown; moving to `/interactions/removed?removal=archived` keeps Regulator chosen; "All contexts" clears it | Stories 1 and 3 |
| Q9 | sign out; sign in as its owner `network-cleared-2`; open draft `RL-CAPTURE-ACTIONS` in the form | four rows marked "AI suggested"; saving before deciding shows "Every person needs a role. Choose a role or remove: (names)." | Story 5 |
| Q10 | `npm run test:e2e:shots-role-lens` (**new script**: `playwright test --config tests/e2e/playwright.config.ts role-lens-screenshots.spec.ts`) | pictures of `contracts/role-lens-ui.md` §6 written to `specs/015-role-lens/evidence/` | P21; SC-007 |

The full suite on this Mac: `npx vitest run --maxWorkers=3`. Long speed runs are not part of this feature
(WVR-PERF-01).
