# Independent review: pr gate

Pass: 5

Blocking findings: 0

## Blocking
- None.

## Worth fixing
- G3 is stale for `specs/003-synthetic-data-pack-and/cost-model.md`, `quickstart.md`, `threat-model.md`, and `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` because implementation changed approved plan documents. A person should re-approve G3 or raise a change request at G5.
- `specs/003-synthetic-data-pack-and/tasks.md:T061`: T061 remains unticked and outside F-003 scope, with 12 catalogue processing locations unresolved. A person should record the approved residency decision at G5; this is not a feature implementation blocker under the F-003 scope decision.
- Earlier blocking finding 1 is fixed: F-003 seeds now use `records`, and `tests/integration/mock-seed-loader.test.ts:13-19` creates real mock runs for SYS-006 and SYS-009 and reads their records.
- Earlier blocking finding 2 is fixed: `data/synthetic/reconcile-seeds.ts:10-62` validates pack IDs, pack versions, SYS/CON mappings and item IDs; `tests/unit/mock-seed.test.ts:25-55` covers wrong versions, wrong item IDs and malformed seeds.
- Earlier blocking finding 3 is fixed: `data/synthetic/generate-pack.ts:101-113` now creates one pending audit record per item with null actor and approval fields, and `data/synthetic/answer-key/writing-audit.json` contains 18 records matching all 18 pack items. No approval or named reviewer is invented.

## Checked and found sound
- The prior pass fixes changed no additional behavior outside the three requested corrections.
- `mocks/shared/run-manager.ts:54-55` now accepts generated F-003 seeds because `data/synthetic/derive-seeds.ts:10-27` supplies `records`; the integration test creates and reads both SYS-006 and SYS-009 runs.
- `data/synthetic/reconcile-seeds.ts:10-62` and `data/synthetic/validate-pack.ts:12-20` validate actual seed content before pack validation passes.
- `tests/unit/mock-seed.test.ts:25-55` has arrange-act-assert cases for wrong pack version, wrong item ID and malformed seed; FR-008 and FR-014 paths are covered.
- `data/synthetic/answer-key/writing-audit.json` has 18 records for 18 pack items, with `reviewStatus: pending` and no invented `actorId`, `approvedBy` or `approvedAt`; `tests/unit/answer-key-isolation.test.ts:65-88` asserts this completeness and isolation.
- Observed generated output counts: 18 pack items, 24 seeds, 2 organisations and 3 synthetic people; the runtime pack review status is `pending`.
- Observed verification: `npm run generate` and `npm run validate` passed; `npm test -- --reporter=dot` passed 44 test files and 85 tests; `npm run build`, `npm run lint`, and `npm run type-check` passed. Baseline hash and G4 chain gate checks passed.
- `specs/003-synthetic-data-pack-and/implementation-notes.md:1-24` has the required How to read this change section.
