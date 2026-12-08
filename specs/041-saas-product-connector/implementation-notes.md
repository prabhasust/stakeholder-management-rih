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

`seed-routing.json` needed no change: events are routed on the item itself. Two existing tests gained a SYS-017 case: `seed-routing.test.ts` compares SaaS records with the SaaS derivation, and `framework-pack-items.test.ts` expects the events appended last.

## First failing run

| Test | Task | First failing result |
|---|---|---|
| `tests/unit/saas-domain-stores.test.ts` | T004 | file fails to load: no `packages/saas-domain/in-memory-stores` |
| `tests/unit/saas-seed.test.ts`, `tests/contract/saas-seed-schema.test.ts` | T006 | 6 of 14 fail: no linked stakeholder, change time, event or profile fields |

## Plan documents updated

G3 shows as stale for these; that is expected, and a person re-approves them at the code gate.

| File | Task | What changed |
|---|---|---|
| `contracts/saas-product.openapi.yaml` | T003 | `customFields`: the class is per value; `public` is only the floor |
| `contracts/saas-bff.openapi.yaml` | T003 | `/changes`: a disabled connector or a product 404 or 409 is 503 |
| `contracts/saas-ports.md` | T003, T005 | one shared connector instance; `has(eventId)` on the outcome store |
| `data-model.md` | T003 | §3 step 4 (sensitive and unreadable cases); §7.2 probe plan file |

**For G5**: the data class approval for this feature (DC-02) must name `customFields`.

## Decisions taken by default

- ASSUMPTION: `data-model.md` §3 names `ConnectorError.detail`, which F-002's `ConnectorError` does not have. The detail code is carried in the existing `ruleId` field ("the rule that refused the call"), so F-002's interface does not change.
- ASSUMPTION: `SaasWebhookOutcomeStore` has one operation more than `saas-ports.md` lists, `has(eventId)`, because `listUnprocessed` must know which deliveries have an outcome.
- ASSUMPTION: `SendRequest` keeps `heldDataClass`, because the F-012 work item needs the highest class of the held fields (§4.4) and the job has no outbound gate to work it out again.
