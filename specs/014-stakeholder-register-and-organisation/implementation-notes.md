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
| T004 | 2026-12-05 18:46 | `npm test -- tests/contract/con-01-phone-and-unit.test.ts` | first run (Observed): **1 file failed, 26 tests skipped**: the identity mock refused the test seed, "has a field it does not allow at records.0.realInterfaceForm: businessPhones" (CR-F014-02 not built) |
| T006 | 2026-12-05 18:52 | `npm test -- tests/unit/access-confirm-grant.test.ts` | first run (Observed): **5 failed, 4 passed**: the data steward's approve on an unverified account was refused; `mayConfirmUnverifiedStakeholder` is not a function; `factsOf(...).verified` was undefined; the steward's business actions lack `approve`; the access answer key has no `unverified-stakeholder` row. The 4 that pass are the refusals that hold today (verified record, unknown flag, out of scope, non-stakeholder table) |
| T008 | 2026-12-05 19:05 | `npm run generate`; `npm test -- tests/contract/con-01-phone-and-unit.test.ts`; `npm test -- con-01 identity f004 f009 directory seed pickup` | `generate`: success; `sys-001.json` changed, new generation **GEN-011, review pending**. T004: **26 of 26 passed**. F-004/F-009 suites: **667 passed, 9 failed, 2 skipped** (88 files). All 9 fail for one reason, the FR-033 review control: "The seed GEN-011 has no review record yet. A person must review it and write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-011.yaml" (`f009-every-change-kind.test.ts` ×8, `records-seed-version.test.ts` ×1). They pass once a person records that review; the agent may not write it (human-owned) |
| T010 | 2026-12-05 19:14 | `npm run generate`; `npm test -- tests/unit/access-confirm-grant.test.ts`; `npm test -- access ring-fencing record-facts role` | T006: **9 of 9 passed**. F-006 suites: **905 passed, 5 failed, 22 skipped** (85 files). The role matrix (`access-role-matrix`), mock parity (`access-mock-parity`) and answer-key suites pass with the new row. Of the 5: 3 (`access-started-backend` ×3) and 1 file (`access-probe-records`) fail because `startSystem()` refuses the unreviewed seed GEN-011 (T008 row); 2 are `access-offline`, the environment failure already recorded at T007 |
| T011 | 2026-12-05 19:24 | `npm test -- tests/unit/shell/feature-pages.test.tsx`; e2e `tests/e2e/register-routes.spec.ts` | unit first run (Observed): **1 file failed**, `Failed to resolve import ".../shared/shell/feature-pages"` (CR-F014-03 not built). e2e: **not run**: Playwright needs the started system, which refuses the unreviewed seed GEN-011 (T008 row) |
| T012 | 2026-12-05 19:33 | `npm test -- tests/unit/shell apps/web` | **246 of 246 passed** (31 files), T011's 11 included. Before F-010's examples moved (below), 4 F-010 assertions failed because they say Stakeholders is not built. e2e (T011 and F-010's): **not run**, started system refuses GEN-011 |
| T013 | 2026-12-05 19:45 | `npm test -- tests/unit/register-pack-items.test.ts tests/unit/register-answer-key.test.ts tests/security/answer-key-not-loaded.test.ts` | first run (Observed): **17 failed, 24 passed** (3 files). The failures are the ones expected before T014: no pack 2.6.0, no `register-plan.json`, no register answer key, no generation log, no `register-items.ts`, and no register organisations or people in the records seed. The checks that pass hold today: the pack 2.5.0 items are unchanged, the existing internal people are paired with hub user accounts, every link names a seeded person, and the existing answer-key scans. `tests/system/register-pack-internal-people.test.ts`: **not run**, because it needs `startSystem()`, which refuses GEN-011 (T008 row). It passes at T031. Shared support: `tests/support/register-pack.ts` |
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

T008 (CR-F014-02) changes F-004's files as the CR lists: `mocks/identity/graph-routes.ts`, `connectors/entra-directory/graph-mapping.ts`, `index.ts` (the port), `directory-connector.ts`, `specs/004-sign-in-with-entra/connector-specification-con-01.md` ("Added by F-014"), `contracts/identity-seed.schema.json`, `data/synthetic/directory/generate-directory.ts` and `seeds/sys-001.json`. Beyond the list, also needed:

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` | F-004 | `UserSelect` accepts the two field names and `User` declares them; otherwise the mock's reply would break its own contract (additionalProperties false) | F-004 contract suites pass (T008 row) |
| `specs/009-joiners-movers-and-leavers/contracts/identity-mock-directory-changes.openapi.yaml` | F-009 | `getUserAccount` accepts a second `$select` value, `id,accountEnabled,businessPhones,department`, and `UserAccount` declares the two fields. The F-009 value and reply are unchanged | F-009 suites pass apart from the GEN-011 review refusals (T008 row) |
| `mocks/identity/identity-seed.ts` | F-004 | `SeedUser` gains the two optional fields (type only) | pass |
| `data/synthetic/answer-key/framework-answer-key.json`, `generated/pack.json`, `generated/canonical-hashes.json`, `directory/generation-log.json` | F-003/F-004 | regenerated by `npm run generate`; they record the seed's new hash and GEN-011 | — |

T010 (CR-F014-06 part A) changes F-006's files as the CR lists: `role-rights.ts`, `decide-action.ts`, `services/bff/src/access/record-facts.ts`, `mocks/record-store/role-rights-copy.ts`, `data/synthetic/access-answer-key.ts` (and the regenerated `access-answer-key.json`). Beyond the list, also needed:

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `specs/006-access-model/contracts/access-answer-key.schema.json` | F-006 | `qualifier` enum gains `unverified-stakeholder`, the one new row kind. Additive | `access-answer-key.test.ts`, `access-contract-files.test.ts` pass |
| `tests/security/access-role-matrix.test.ts`, `tests/security/access-mock-parity.test.ts` | F-006 | each builds a record from a key row's qualifier; one line adds `verified: false` for `unverified-stakeholder`, so the new row can be reproduced. No check removed | pass |

T012 (CR-F014-03) changes F-010's files as the CR lists: new `apps/web/src/shared/shell/feature-pages.ts`, `Shell.tsx` (`pageFor`, now exported for TS-36), `route-decision.ts` (optional fifth argument `subPathOwners`; without it, sub-paths are decided as in F-010), `navigation-catalogue.ts`. Beyond the list, F-010's tests that use Stakeholders as the example of an item that is **not built**: CR-F014-03 builds it, so the example moves to Priority map, which is still not built and has the same roles. What each test checks is unchanged:

| File | Owner | What changed |
|---|---|---|
| `tests/unit/shell/navigation-catalogue.test.ts` | F-010 | "only home is built" → home, stakeholders and organisations are built, nothing else |
| `tests/unit/shell/route-decision.test.ts` | F-010 | the three not-ready-yet examples use `/priority-map` |
| `tests/e2e/shell-accessibility.spec.ts`, `shell-closing-verification.spec.ts`, `shell-footer.spec.ts`, `shell-frame.spec.ts`, `shell-marker.spec.ts`, `tests/performance/shell-pages.perf.spec.ts` | F-010 | the not-ready-yet page is opened at `/priority-map` (not run: GEN-011) |

- **ASSUMPTION (T011, T012): a hidden item's sub-path is refused, not "not found".** TS-36 and T011 say "a role that may not see the item gets not found for its sub-paths (T-16)", and the CR says "still gets `not_found`". F-010 actually answers **refused** (FR-030; `route-decision.test.ts`; `shell-refused.spec.ts`, "a Compliance Reviewer opening /stakeholders/ABC sees the FR-030 text"), and the CR says role hiding is unchanged and F-010's suites pass unchanged. The answer is kept as F-010's. TS-36 checks what T-16 needs: such a sub-path never decides `item_page`, and gets the same answer as the item whatever the id, so the address tells nothing about the record. Changing it to "not found" would change F-010's approved FR-030 behaviour, which this CR does not cover. **For the reviewer**: confirm, or raise it with F-010's owner.
- **ASSUMPTION (T010): "exactly one changed value" in the F-006 key.** The key has no per-role `actions` list; it has one row per user, action and kind. The new right appears as one added row per data steward per stakeholder kind (`approve`, `accounts`/`contacts`, qualifier `unverified-stakeholder`, `allowed`). The row every user already had (`approve`, qualifier `none`, `refused`) stays, and now reads as "on a verified record". `getMyAccess` gains `approve` in the data steward's business `actions` and no area (TS-28 unit part).

## Decisions taken by default

- **ASSUMPTION (T007):** the contract's `$filter` limit goes from 2,000 to 8,000 characters, because an `In` of 100 ids is about 4,000. The most restrictive limit that still allows FR-010's 100 values.
- **ASSUMPTION (T007):** the audited columns are an organisation's `name`, parent, responsible person, `srih_verified` and `statecode`, and a person's responsible person, `srih_verified`, `statecode` and `srih_persontype` (CR-F014-01 B; the mock's `AUDITED_COLUMNS`). `earlierName` and `nameChangedOn` are not audited, so a rename shows one `name` change.
- **ASSUMPTION (T007):** "seed rows without them read `verified: true`" is done in CON-08's mapping (`withStoredDefaults`), and only when `verified` is asked for. It is not a value written into the store, so a real store's empty column reads the same way.
- **ASSUMPTION (T007):** a change set that the records mock gets in `bad_data` mode is not applied and the reply is malformed, so the caller is never told a change set it cannot read was saved. A single write in `bad_data` mode is applied, as in every F-005 write.
- **ASSUMPTION (T007):** `listAbove` reads one page of 100 and refuses a reply that has a next page (`bad_data`). No hierarchy has more than 100 levels.
- **ASSUMPTION (T007):** a cast of an audit call context is refused `forbidden` on the user path (its identity is `service`), which is stricter than "no `changes`".
- **ASSUMPTION (T004, T008): the two new CON-01 fields are opt-in.** CR-F014-02 adds `businessPhones` and `department` to `listUsers` and `getUserAccount`, and T004/T008 say the F-004 and F-009 suites pass unchanged. Those suites pin `listUsers` to exactly eight fields (`con-01-contract.test.ts`) and `getUserAccount` to `$select=id,accountEnabled` and a two-field reply (`con-01-member-accounts.test.ts`, privacy P-03). Both can hold only if the fields are read on request, so both calls take `{ workContact: true }`. Without it they send and return exactly what they did before. This is the most restrictive option: no existing caller reads more personal data than before.
- **ASSUMPTION (T004, T008): no work phone is seeded.** T008 asks for "fictional-range phones". F-003's approved decision D-001 (`specs/003-synthetic-data-pack-and/spec.md`) says the pack holds **no phone value** until a person records the fictional-use ranges in `data/synthetic/world-facts/world-facts.json` with source and date. None is recorded, so the identity seed holds no `businessPhones` value, and no range is invented. TS-35 checks that every seeded phone passes `phone-safety.ts` and that there are none while no range is recorded. Internal people therefore have an empty work phone until a person records a range (for the data designer, D8 of the synthetic data spec).
- **ASSUMPTION (T008): units come from the cast plan.** Each Evo-Sim account's `department` is one of the seven client units of `data/synthetic/persons/cast-plan.json` (`personKind: "evoenergy"`), taken in turn in name order. No new name is invented, so nothing is added to the writing audit. A Gov-Sim mailbox has no unit.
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
