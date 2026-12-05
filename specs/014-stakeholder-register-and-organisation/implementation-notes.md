# F-014 implementation notes: Stakeholder register and organisation structure

Branch `sdd/F-014`. Nothing was committed, pushed or opened as a pull request (`prompts/implement-guardrails.md`).
Evidence is **Observed** (run in this session and the result seen) unless marked **Inferred** or **not run**.

## How to read this change

This run finished 7 of the 40 tasks: T001, T002, T003, T005, T007 and T009, plus the T003 test files. These are the foundations under the register. The register's doors, pages and pack 2.6.0 are not built yet (see "Where the run stopped"). Read the change in this order:

1. **Store contract** `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (1.3.0): the two new paths (`/$batch`, `/contacts(srih_hubuser={hubUser})`), `AuditEntry.changedata`, `ChangeSetRequest`/`ChangeSetResponse`, and the four organisation columns.
2. **Records mock**: `mocks/record-store/change-set.ts` (all or none, using `store.snapshot()`), `directory-sync.ts` (RS-18), `lookups.ts` `readAuditedChangeHistory` (RS-19), `store.ts` (`AUDITED_COLUMNS`, earlier and new values), `odata-query.ts` (`In`, `Above`, `Under`), and `operations.ts` `hierarchyReader`. `server.ts` routes the two new identities before any user route.
3. **CON-08**: `connectors/record-store/port.ts` (the two marked contexts and `RegisterStorePort`), `audit-call-mark.ts`, `testing/audit-call-context.ts` (the only maker of an audit call context), the "F-014" section of `record-store-connector.ts`, and the "F-014 CR-F014-01" section of `mapping.ts`.
4. **Access model** (CR-F014-04): `packages/access-model/decide-action.ts` (`isDirectoryOwned`), `vocabulary.ts` (`directory_owned`), `services/bff/src/access/record-facts.ts` (`personType`).
5. **Tests**: `tests/support/register-store-harness.ts`, then the T003 files listed in the Progress table, and `tests/unit/access-internal-people.test.ts`.

## Where the run stopped

| Task | State | Why |
|---|---|---|
| T004, T008 | open | T008 must regenerate the identity seed (`npm run generate`), which this session could not run. T004 is left with T008 so that one person runs both |
| T006, T010 | open | T010 changes the F-006 access answer key generator, and the key must be regenerated (`npm run generate`). Not built this run |
| T011, T012 | open | not reached in this run |
| T013, T014 | open | pack 2.6.0 needs `npm run generate`, `npm run validate` and `npm run reconcile`, which this session could not run |
| T015 to T040 | open | they read pack 2.6.0 and its answer key (T014) |

## Progress

| Task | Time (Canberra) | Test command | Result |
|---|---|---|---|
| T001 | 2026-12-05 18:15 | `npm test -- tests/contract/register-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` | first run: 4 failed, 11 passed (finding F1 below); after the fix: 24 of 24 passed, 0 convention findings |
| T002 | 2026-12-05 18:20 | same, plus `tests/contract/records-bff-contract.test.ts`, `tests/system/record-door-problems.test.ts`, `tests/system/door-inventory.test.ts` (the other users of the changed helper) | 5 of 5 files passed |
| T003 | 2026-12-05 18:26 | `npm test -- tests/contract/record-store-{change-sets,history-values,directory-sync,organisation-fields,hierarchy,where-in,f014-faults,f014-request-id}.test.ts tests/security/audit-call-context.test.ts` | first run (Observed): **9 of 9 files failed**, `Cannot find module '../../connectors/record-store/testing/audit-call-context'` (CR-F014-01 not built yet). Shared support: `tests/support/register-store-harness.ts` |
| T007 | 2026-12-05 18:37 | same T003 command; then `npm test` (whole suite) | T003: **88 passed, 3 failed**. The 3 are part E (`record-store-hierarchy.test.ts`): the records seed holds no hidden-middle chain ("FR-030 item, pack 2.6.0"), and T007 says that part passes at T014. Whole suite: 5125 passed, 15 failed, 19 skipped. Of the 15: 3 are part E as above. 1 was `tests/unit/records-mock-description.test.ts`, which pins the contract version; it is updated to 1.3.0 and now passes. 1 is `served-contracts.test.ts`: the register contract is not listed yet. It was already failing on the branch, and T016 lists it. 10 tests and 1 file fail because of the environment: the worktree's `node_modules` has no `.bin` and no `vitest/vitest.mjs`. The affected tests spawn `depcruise`, `tsc`, `eslint` or a child `vitest` (`root-quality-commands`, `mock-boundary`, `web-direct-call-boundary`, `access-offline`, `document-store-offline`, `records-offline`) and fail with ENOENT or "Cannot find module" (Observed). The F-005 and F-006 suites otherwise pass |
| T005 | 2026-12-05 18:38 | `npm test -- tests/unit/access-internal-people.test.ts` | first run (Observed): **4 failed, 3 passed**: `engager create` was allowed; `refusesDirectoryOwnedChange` is not a function; `factsOf(...).personType` was undefined; a proposed internal create was allowed |
| T009 | 2026-12-05 18:41 | `npm test -- access ring-fencing record-facts` (T005 and every F-006 access suite) | 880 passed, 2 failed, 17 skipped. The 2 are `access-offline.test.ts`, which fails because of the environment (no local `vitest.mjs`, see T007). T005: 7 of 7 passed |

## T001 first failing run and findings (Observed)

Command: `npm test -- tests/contract/register-bff-contract.test.ts tests/contract/record-door-conventions.test.ts`.
First run, 2026-12-05 18:13: **4 failed, 11 passed**. Every failure had one cause:

- **F1.** `References in …/register-bff.openapi.yaml go round in a loop` from `tests/helpers/openapi-refs.ts`
  `dereference`, raised by `TreeNode` (its `children` are `TreeNode`s) and `TreeView` (whose `descendants` is a
  `TreeNode`). It failed the RDC-12 check of the conventions test (both `it`s), the "every object schema refuses
  undeclared properties" check and the "every schema compiles with ajv 2020" check.
  **Not a contract defect.** A recursive schema is valid OpenAPI 3.1 / JSON Schema 2020, and a nested tree is the shape
  plan.md and `data-model.md` name. Rewriting the tree as a flat list would change field names, which T002 forbids.
  **Fix (in the test helper, not the contract):** `dereference` now writes the reference that would start a schema
  again as `{ $ref: "#<anchor>" }` and gives the schema that `$anchor`, so a validator still follows the recursion and
  a check sees each schema once. A new test proves the recursion is validated at every depth (a grandchild node with an
  undeclared `depth` property is refused).

No other finding: every `$ref` resolves (into F-006's `access-bff.openapi.yaml` and F-013's `records-bff.openapi.yaml`
only); exactly 19 operations, 8 read and 11 write, as plan.md names; no `/history` path; every object schema sets
`additionalProperties: false`; every operation declares 400, 401, 403, 429 and 503 with F-006's `Problem`; every write
takes `Idempotency-Key` and every change of a record already read takes `If-Match`; the answer-key schema compiles under
ajv 2020; the conventions check gives 0 findings against RDC-01 to RDC-12 for the 19 register doors.

**Contract files changed by T002: none** (no finding was in them).

`spectral`: **not run**. Spectral is not installed (F-008 OD-4); the checks above run as Vitest tests over the parsed YAML.

## Plan documents updated

For re-approval at the code gate (AGENTS.md "Stale approvals"; G3 will report STALE for these):

| File | Task | What changed |
|---|---|---|
| `architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md` | T002 (a), (b) | Part B port row: `createAuditCallContext` exported only from `connectors/record-store/testing/audit-call-context.ts`, never from `connectors/record-store/index.ts`; the import check is transitive. Part B mock `store.ts` row: `records-audit` uses the run-bound, simulated-only token. Part B negative test text: transitive import scan |
| `threat-model.md` | T002 (a), (b) | T-23 control: the test-support entry point, the transitive check and the run-bound token |
| `test-strategy.md` | T002 (a), (b) | TS-44: transitive import scan, `index.ts` export check, static token refused; fail criteria to match |
| `plan.md` | T002 (c) | P17 row: S6 is the change-history-values sequence (a user's history read and the audit call context), not the removed history door |

## Changes to another feature's files outside a CR

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `tests/helpers/openapi-refs.ts` | F-013 | `dereference` handles a recursive schema (finding F1) instead of throwing. Output for non-recursive schemas is unchanged | `tests/contract/records-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts`, `tests/system/record-door-problems.test.ts`, `tests/system/door-inventory.test.ts` pass unchanged (Observed, 18:20) |
| `tests/contract/record-door-conventions.test.ts` | F-013 | Always reads the register contract (T001 asks for it) and one test that its 19 doors give 0 findings | passes (Observed) |

T007 (CR-F014-01) changes F-005's files as the CR lists: `record-store-webapi.openapi.yaml` (1.2.0 → 1.3.0, additive), `contracts/record-store-port.md` ("F-014 additions"), `mocks/record-store/*`, `connectors/record-store/*`, `packages/canonical-model/schemas/organisation.schema.json`. Beyond the list, also needed:

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `packages/canonical-model/types.ts` | F-005 | `Organisation` and its field list gain the four fields; the list must match the schema | pass (whole suite, Observed) |
| `mocks/shared/persona.ts` | F-002 | two fixed personas (`MOCK-RECORDS-DIRECTORY-SYNC-PERSONA`, `MOCK-RECORDS-AUDIT-PERSONA`) so the run manager issues their run-bound tokens | pass |
| `tests/contract/record-store-contract-file.test.ts`, `tests/unit/records-mock-description.test.ts` | F-005 | the pinned contract version 1.2.0 → 1.3.0, with a comment line, as F-007 did for 1.2.0. No check removed | pass |
| `mocks/record-store/description.ts` | F-005 | the "left out" line no longer says batch and the In, Above and Under functions are left out | pass |

## Decisions taken by default

- **ASSUMPTION (T007):** the contract's `$filter` limit goes from 2,000 to 8,000 characters, because an `In` of 100 ids is about 4,000. The most restrictive limit that still allows FR-010's 100 values.
- **ASSUMPTION (T007):** the audited columns are an organisation's `name`, parent, responsible person, `srih_verified` and `statecode`, and a person's responsible person, `srih_verified`, `statecode` and `srih_persontype` (CR-F014-01 B; the mock's `AUDITED_COLUMNS`). `earlierName` and `nameChangedOn` are not audited, so a rename shows one `name` change.
- **ASSUMPTION (T007):** "seed rows without them read `verified: true`" is done in CON-08's mapping (`withStoredDefaults`), and only when `verified` is asked for. It is not a value written into the store, so a real store's empty column reads the same way.
- **ASSUMPTION (T007):** a change set that the records mock gets in `bad_data` mode is not applied and the reply is malformed, so the caller is never told a change set it cannot read was saved. A single write in `bad_data` mode is applied, as in every F-005 write.
- **ASSUMPTION (T007):** `listAbove` reads one page of 100 and refuses a reply that has a next page (`bad_data`). No hierarchy has more than 100 levels.
- **ASSUMPTION (T007):** a cast of an audit call context is refused `forbidden` on the user path (its identity is `service`), which is stricter than "no `changes`".
- **ASSUMPTION (T009):** the internal-person rule is enforced in the BFF (`decideAction`, `directory_owned`), and the records mock's copy (`refusesDirectoryOwnedChange`) is compared with it in tests. The mock does not refuse a user's write of an internal person, because F-005's own suite (`record-model-behaviour.test.ts` T-DM-09, `record-link-rules.test.ts`) creates internal people as a user, and that suite must pass unchanged. The directory sync is limited at the store by RS-18.

## Author self-check (prompts/author-self-check.md, Implement list), run at the end of this session

| Check | Result |
|---|---|
| Output is the size the spec says | Not yet applicable: the pack (T014) is not built. Nothing in this run generates records |
| Behaviour implemented, not named | Change sets, the directory sync upsert, the history values, the hierarchy and `In` all act in both the mock and the connector, and the tests read the store back. Finding: the mock's `refusesDirectoryOwnedChange` is compared only; it is not applied to store writes. This is kept on purpose and recorded under "Decisions taken by default" (T009) |
| Each test failed first, and asserts what a caller observes | Yes: first failing runs are recorded for T001, T003 and T005 (Observed) |
| Responses match the contract exactly | The connector checks `ChangeSetResponse`, `AuditEntry` (with `changedata`) and record pages against the contract, which refuses undeclared properties |
| Nothing unsafe is reachable | The audit context is simulated only and refused `unavailable` otherwise. A static token gets 401. Any other route for either new identity gets 403. Any other context on `writeInternalPerson` gets `not_allowed`. The import scan finds the audit context's maker unreachable from `services/` and `apps/` |
| `tasks.md` only ticked | Yes |
| Checks pass in this run | Not all: tests pass apart from the expected and environment failures (Progress, T007). **Lint and type check did not run**: `scripts/run-quality-checks.ts` calls `./node_modules/.bin/eslint` and `tsc`, and this worktree has no `node_modules/.bin`. `@ts-expect-error` lines in the T003 and T005 tests are therefore not yet checked by the compiler |
| Readable code | Small functions with comments that say why. The new mock rules are in their own files (`change-set.ts`, `directory-sync.ts`) |

## Traceability (after_implement hook, Observed)

`python3 governance/scripts/check_traceability.py --feature 014 --stage implement` reported **TRACEABILITY FAILED**. Every requirement has a task, and no ID is unknown. 25 requirements have no test yet: BI-001, BRU-003, BRU-006, BRU-008, FS-ADM-01, FS-INT-06, FS-MIG-03, FS-NOT-07, FS-R2-03, FS-REG-02, FS-REG-04, FS-REG-06 to FS-REG-10, SIM-DAT-08, SYN-CHK-02, SYN-CHK-04, SYN-CHK-11, SYN-GEN-03, SYN-ORG-01, SYN-ORG-03, SYN-ORG-04, SYN-SAF-05. Their tests belong to tasks that are still open (T010, T013 onward). Report: `traceability.md`.

## For a person

1. **Install dev dependencies in the worktree**, so that `node_modules/.bin` exists. Then run `npm run lint` and `npm run type-check` (neither ran this session), and rerun the offline and boundary suites that failed because the binaries were missing.
2. **Run the generators** that this session could not run: `npm run generate`, `npm run validate`, `npm run reconcile`. They are needed for T008 (the identity seed), T010 (the access answer key) and T014 (pack 2.6.0). Then resume the implement stage from T004.
3. **Decide** whether the records mock should also refuse a user's write of an internal person (the T009 assumption). That would change F-005's RS-06 tests, so it needs a CR.
4. **Re-approve** the plan documents listed above at the code gate (G3 STALE is expected).
