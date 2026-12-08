# Implementation notes: F-040 Azure integration services connector

Written by the implementer (role B08). `tasks.md` is changed only by ticking boxes.

## Progress

Times are local, 2026-12-08. No commit is made by this run.

| Task | Time | Command and result |
|---|---|---|
| T001 | 12:46 | `npm test -- tests/contract/con-22-contract.test.ts tests/contract/served-contracts.test.ts`: 5 passed |
| T002 to T005 | 12:47 | document corrections only |
| T006 | 12:48 | base `build`, `lint`, `type-check`, `generate`, `validate`, `reconcile`: pass |
| T007, T008 | 12:48 | `npm test -- tests/contract/con-22-contract.test.ts tests/unit/con-22-limiter.test.ts`: pass |
| T044, T009 | 12:49 | `npm test -- tests/contract/identity-mock-contract.test.ts tests/contract/f004-contracts.test.ts`: 34 passed |
| T010 to T012 | 12:50 | `npm test -- tests/security/ identity- mock-token`: 100 files, 658 passed, 2 todo |
| T013 to T015 | 12:58 | `npm run generate`, `validate`, `reconcile`: pass. `npm test -- tests/unit tests/contract --maxWorkers=3`: 4,344 passed, 1 failed (`flows-seed-reconcile`, a record count); that file re-run after its SYS-020 branch: pass. `type-check` (after adding `invalid_scope` to the identity mock's `OAuthErrorName`, a T012 fix), `lint`: pass |
| T016, T017 | 13:01 | T-KEY-01 failed first (4 of 4: no entries, no fixtures), then `npm test -- tests/unit tests/contract --maxWorkers=3`: 400 files, 4,349 passed; `generate`, `validate`, `reconcile`, `type-check`, `lint`: pass. `f008-pack.test.ts` TS-PACK-07 now expects the two added fixtures (CR-F040-02) |
| T018 to T021 | 13:07 | `npm test -- tests/unit/con-22-mock tests/contract/con-22-contract.test.ts tests/integration/con-22-mock.test.ts tests/security/con-22-mock-tokens.test.ts`: 51 passed; `type-check`, `lint`: pass. Two files not named in the plan, to keep `server.ts` readable: `mocks/azure-integration/contract.ts` and `operations.ts` |
| T022 | 13:22 | `npm test -- tests/integration tests/security --maxWorkers=3`: 313 files, 1,945 passed, 19 skipped, 4 todo; `type-check`, `lint`: pass. One file outside the task's list: `scripts/local-system/start-system.ts` (a free port for `messaging`) |
| T023 | 13:23 | the three test files fail to load: no connector module yet |
| T024, T025 | 13:30 | `npm test -- tests/unit/con-22-settings tests/unit/con-22-mapping tests/security/con-22-refusals`: 55 passed; `type-check`, `lint`: pass. Two files not named in the plan: `outcome.ts`, `outgoing-checks.ts` |
| T026 to T028 | 13:45 | tests first: 5 files failed (17 cases, 2 missing modules). Then `npm test -- tests/unit/con-22 tests/integration/con-22-publish-receive tests/integration/con-22-duplicates tests/security/con-22`: 12 files, 140 passed; `type-check`: pass. Files not named in the plan: `duplicates.ts`, `receive.ts`, `vendor-call.ts`. T026's write of `con-22-identity.test.ts` first replaced T010's T-ID-02 cases; restored from the last snapshot at once and both now live in the file |

Tests changed for the new items, none weakened: `framework-pack-items.test.ts` (`syn_seed_01` sets aside the 24 new items and checks their kinds), `seed-routing.test.ts` (SYS-020 branch), `flows-seed-reconcile.test.ts` (the messaging seed holds one record for each routed message, 18, plus its two fixtures).

## First failing run

| Test | Seen failing |
|---|---|
| T001 operation security; `served-contracts.test.ts` | 12 operations named; the contract unlisted |
| T-DCF-01 | regression guard (the contract was already classed); its mutation is the permanent case that removes `recordId`'s tag and expects it named |
| T-LIM-02 | `createRequestRateLimiter is not a function` |
| T-ID-02 | 7 of 10 failed (401 where a token or `invalid_scope` was expected) |
| T-SEED-01, -02, -03, -06 and `syn_seed_01`, `seed-routing` | missing module `messaging-events`; the old `sys-020.json` refused by the messaging seed schema; 24 expected items absent |
| T-SEED-07 | regression guard. Mutation: the recorded fingerprint of `sys-006.json` was changed (editing the seed itself needs an approval this run does not have); the test failed naming `sys-006.json`; restored, passes |
| T-MCK-02 to -08, T-SEED-04, T-CTR-01 | missing module `mocks/azure-integration/server` |
| `con-22-mock-parts.test.ts` (7) and the lock cases of `con-22-mock-rules.test.ts` | **departure from test-first**: the state and rule modules of T019 and T020 were written before these tests first ran. Checked afterwards by mutation: duplicate detection switched off and `skip` ignored each made one test fail; restored |
| T-CTR-02 mock half | passed first time (the field check is in `contract.ts`, written before it); a renamed copy is refused by name |
| T-MCK-01 | 3 of 3 failed: no `messaging-mock` part, no `system.messaging` |
| T026 (T-PUB, T-REC-01 to -03, T-DUP, T-DCF-04, T-ID-01, T-RID-01, token and client units) | publish and receive returned `unavailable`; missing modules `service-token` and `duplicates` |
| T023 (T-OPS-01, T-MODE-*, T-TLS-01, T-MAP-01, T-OUT-01, T-KIND-01, T-SIZE-01, T-SCOPE-01, T-DCF-02, -03, T-CTR-02 connector half) | missing module `connectors/azure-integration` |

## Plan documents updated

## Base values

Read in this checkout on 2026-12-08 before any code change (T006), all **Observed**.

| Value | Found |
|---|---|
| `packVersion` in `data/synthetic/config/pack.json` on this branch | `2.11.0` (F-051) |
| Base branch the feature merges into | `chore/sdd-factory-setup` (`main` is at pack 2.8.0 and is not the merge target) |
| Pack version on that base now | `2.12.0` (F-016 merged after this branch's last base merge `d1f5e9b`). F-040 therefore takes the next free minor, `2.13.0` (T042) |
| Files in `data/synthetic/seeds/` | 25 |
| Runtime package versions | `@azure/msal-browser` 5.30.0, `@azure/msal-react` 5.8.3, `ajv` 8.17.1, `ajv-formats` 3.0.1, `jose` 6.2.19, `react` 19.3.1, `react-dom` 19.3.1, `yaml` 2.8.0 |
| Base `build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` | all pass. `lint` first failed with no output because the worktree had no `node_modules/.bin`; `npm ci` (locked versions, no package added) fixed it |
| SYN §9 volumes | organisations 10, government people 40, interactions 150, engagers 8, Evoenergy accounts 12 (`tests/fixtures/messaging-seed/seeds-before.json`, 24 seed fingerprints) |

## Hand-offs

## Decisions taken by default

- ASSUMPTION: a message that is both ring-fenced and not approved is refused for the data class first. T025 lists the record rule before the filter, the port contract's "Input rules" lists the data class first; the contract is the higher source. Either way it is `forbidden` with no call.
- ASSUMPTION: the factory takes three options beyond data-model §8's list (`trustedCertificatePem`, `contractPath`, `onDiagnostic`), none read from the environment. Without `onDiagnostic` no diagnostic is written: nothing is hosted yet.

## Gate record

- The spec change was re-approved with G3 on 8 December 2026.
- E09 and E12 ran in plan review pass 2 (`reviews/plan-review.md`).
- No commit is made by this run: `prompts/implement-guardrails.md` says the workflow commits after human approval. This replaces the "one task per commit" line of `tasks.md` for this run.
