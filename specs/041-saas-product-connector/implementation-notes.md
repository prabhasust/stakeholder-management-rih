# Implementation notes: SaaS Product Connector (F-041)

## Base values (T001, 2026-12-08)

- **Observed** pack version on this branch: `2.11.0` (the plan and tasks say `2.10.0`; the branch has moved since).
- **Observed** base branch `chore/sdd-factory-setup` has since taken pack `2.12.0` (F-016), and review ids `GEN-018` and `GEN-009-R8`. This matters at T045.
- **Observed** 25 files in `data/synthetic/seeds/`.
- **Observed** `npm run build`, `lint`, `type-check`: pass. `npm test -- --maxWorkers=3`: 817 files pass, 1 fails (7109 tests pass, 1 fails, 19 skipped, 4 todo). The one failure is the expected `served-contracts.test.ts`.
- **Observed** `generate`, `validate`, `reconcile`: pass, no tracked file changed. `probe`: `result=incomplete` (`recordDoors` and `assistantDoor` not tested; `documentDoors` and `outlookDoors` pass).
- **Observed** DEC-F041-OI01, OI02, REG and DC02 are now in `governance/decisions/DECISIONS.md`. Compared with the plan: no contradiction (empty class list kept and linked stakeholder reference not sent; location placeholder; REG-001 to 003 apply; the approved classes include `customFields` per value, raised to at least `sensitive` for a sensitive source).
- The test run wrote two untracked files under `test-results/`; they were removed.

## Progress

| Task | Time | Check |
|---|---|---|
| T001 | 15:29 | base runs above |
| T004, T005 | 15:29 | `npm test -- tests/unit/saas-domain-stores.test.ts`: 7 pass; `type-check` pass |
| T002 | 15:30 | `saas-contracts`, `served-contracts`: 9 pass. Spectral: `not run` (not installed) |
| T003 | 15:30 | `saas-contracts`: 5 pass |
| T006, T007 | 15:36 | `generate`, `validate`, `reconcile` pass; only `sys-017.json` changed among the seeds; seed, routing and pack tests pass |
| T008 to T011 | 16:00 | mock, fault and webhook tests: 25 pass (all 4 files failed to load first) |
| T012, T013 | 16:15 | start, secrets, deployment and local start tests pass; `type-check` pass |
| T014, T015 | 16:30 | answer-key, reconcile and routing tests: 243 pass; T-KEY-02 mutation file failed the scan, then removed |
| T016, T017 | 16:50 | `saas-outbound-filter`: 19 pass |
| T018, T019 | 17:15 | `saas-connector`, `saas-connector-read`, `saas-data-class-filter`, `saas-outbound-filter`: 39 pass |
| T020, T021 | 17:30 | `saas-send-requests` with the connector tests: 54 pass; `type-check` pass |

`local-start-simulation.test.ts` maps seed `sys-017` to its own part, as it does for the Outlook and assistant seeds. `local-environment.ts` now returns its backend router, so the SaaS mock can mount its controls after mock control has started.

`seed-routing.json` needed no change: events are routed on the item itself. Two existing tests gained a SYS-017 case: `seed-routing.test.ts` compares SaaS records with the SaaS derivation, and `framework-pack-items.test.ts` expects the events appended last.

## First failing run

| Test | Task | First failing result |
|---|---|---|
| `tests/unit/saas-domain-stores.test.ts` | T004 | file fails to load: no `packages/saas-domain/in-memory-stores` |
| `tests/unit/saas-seed.test.ts`, `tests/contract/saas-seed-schema.test.ts` | T006 | 6 of 14 fail: no linked stakeholder, change time, event or profile fields |
| `saas-mock`, `saas-mock-faults`, `saas-mock-webhook`, `saas-mock-security` | T008, T009 | all 4 files fail to load: no `mocks/saas-product/server` |
| `saas-start`, `saas-secrets` | T012 | 5 fail: no SaaS part and no `system.saas` |
| `saas-answer-key` | T014 | 5 fail: no SaaS results in the key |
| `saas-outbound-filter` | T016 | written in the same step as the filter, so not seen failing before it; with `connectors/saas-product/index.ts` moved aside afterwards the file fails to load |
| `saas-connector`, `saas-connector-read`, `saas-data-class-filter` | T018 | 20 of 20 fail: the factory had no operations |
| `saas-send-requests` | T020 | file fails to load: no `packages/saas-domain/send-requests` |
| `answer-key-isolation` (T-KEY-02) | T014 | regression guard; mutation `packages/saas-domain/zz-mutation.ts` importing the key failed it |
| `saas-seed` T-SEED-08, `saas-deployment` T-SEC-01, `saas-contracts` T-CTR-00 | T002, T006, T012 | regression guard: each file holds the mutation case, which fails the check as intended |

## Plan documents updated

G3 shows as stale for these; that is expected, and a person re-approves them at the code gate.

| File | Task | What changed |
|---|---|---|
| `contracts/saas-product.openapi.yaml` | T003 | `customFields`: the class is per value; `public` is only the floor |
| `contracts/saas-bff.openapi.yaml` | T003 | `/changes`: a disabled connector or a product 404 or 409 is 503 |
| `contracts/saas-ports.md` | T003, T005 | one shared connector instance; `has(eventId)` on the outcome store |
| `data-model.md` | T003, T015 | §3 step 4 (sensitive and unreadable cases); §7.2 probe plan file; §9 field `saasTests` |
| `mock-specifications/saas-mock.md` | T010, T013 | SM-04 start settings; the control routes; offers are not returned by a read |

**For G5**: the data class approval for this feature (DC-02) must name `customFields`.

## Decisions taken by default

- ASSUMPTION: `data-model.md` §3 names `ConnectorError.detail`, which F-002's `ConnectorError` does not have. The detail code is carried in the existing `ruleId` field ("the rule that refused the call"), so F-002's interface does not change.
- ASSUMPTION: `SaasWebhookOutcomeStore` has one operation more than `saas-ports.md` lists, `has(eventId)`, because `listUnprocessed` must know which deliveries have an outcome.
- ASSUMPTION: `sendRecord` and `filter` take a `SendableRecord` (an `OutboundRecord` whose title and date may be absent), so a delivery can pass the held fields only and nothing that was not held.
- ASSUMPTION: `SendRequest` keeps `heldDataClass`, because the F-012 work item needs the highest class of the held fields (§4.4) and the job has no outbound gate to work it out again.
