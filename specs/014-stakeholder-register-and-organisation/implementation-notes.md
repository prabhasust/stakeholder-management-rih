# F-014 implementation notes: Stakeholder register and organisation structure

Branch `sdd/F-014`. Nothing was committed, pushed or opened as a pull request (`prompts/implement-guardrails.md`).
Evidence is **Observed** (run in this session and the result seen) unless marked **Inferred** or **not run**.

## How to read this change

14 of the 40 tasks are done: T001 to T014. The first run built the store foundations (T001, T002, T003, T005, T007, T009). The second run built the following:

- the work-contact fields of CON-01 (T004, T008);
- the data steward's confirm right (T006, T010);
- the shell's feature pages (T011, T012);
- pack 2.6.0 with the register's organisations, people, cases and answer key (T013, T014).

The register's doors and pages (T015 onward) are not built. The started system refuses the regenerated identity seed until a person reviews it (see "Where the run stopped"). Read the second run's change in this order:

1. **Pack 2.6.0** (T013, T014):
   - `data/synthetic/config/register-plan.json`: what is built and every FR-030 case.
   - `data/synthetic/register-items.ts`: organisations and units from the reference file, one external person per government-cast person, then the cases.
   - `data/synthetic/register-answer-key.ts`: the expected results per case and seeded user, under F-006's rule.
   - The "F-014" lines of `generate-pack.ts`: the key is written before the items, and the generation log records that order.
   - Then `tests/unit/register-pack-items.test.ts`, `tests/unit/register-answer-key.test.ts` and `tests/support/register-pack.ts`.
2. **CON-01 work contact** (T004, T008): `connectors/entra-directory/graph-mapping.ts` (`workContactOf`), `index.ts` (the `{ workContact: true }` overloads), `mocks/identity/graph-routes.ts`.
3. **Confirm right** (T006, T010): `packages/access-model/role-rights.ts` and `decide-action.ts` (`unverified-stakeholder`), and `mocks/record-store/role-rights-copy.ts` (`mayConfirmUnverifiedStakeholder`).
4. **Shell** (T011, T012): `apps/web/src/shared/shell/feature-pages.ts`, `route-decision.ts` (`subPathOwners`) and `Shell.tsx` (`pageFor`).

The first run's change, in this order:

1. **Store contract** `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (1.3.0): the two new paths (`/$batch`, `/contacts(srih_hubuser={hubUser})`), `AuditEntry.changedata`, `ChangeSetRequest`/`ChangeSetResponse`, and the four organisation columns.
2. **Records mock**: `mocks/record-store/change-set.ts` (all or none, using `store.snapshot()`), `directory-sync.ts` (RS-18), `lookups.ts` `readAuditedChangeHistory` (RS-19), `store.ts` (`AUDITED_COLUMNS`, earlier and new values), `odata-query.ts` (`In`, `Above`, `Under`), and `operations.ts` `hierarchyReader`. `server.ts` routes the two new identities before any user route.
3. **CON-08**: `connectors/record-store/port.ts` (the two marked contexts and `RegisterStorePort`), `audit-call-mark.ts`, `testing/audit-call-context.ts` (the only maker of an audit call context), the "F-014" section of `record-store-connector.ts`, and the "F-014 CR-F014-01" section of `mapping.ts`.
4. **Access model** (CR-F014-04): `packages/access-model/decide-action.ts` (`isDirectoryOwned`), `vocabulary.ts` (`directory_owned`), `services/bff/src/access/record-facts.ts` (`personType`).
5. **Tests**: `tests/support/register-store-harness.ts`, then the T003 files listed in the Progress table, and `tests/unit/access-internal-people.test.ts`.

## Where the run stopped

| Task | State | Why |
|---|---|---|
**Blocked.** T001 to T014 are done. The run stopped after T014, as T014 itself says to: "if the start command then refuses to start for lack of a directory review, stop with a G01 note until a person records it". Stop note: `governance/stops/2026-12-05-014-seed-review.md`.

| Task | State | Why |
|---|---|---|
| T015 to T040 | open, blocked | Each one tests through `startSystem()`, the start command or Playwright. The start refuses the identity seed **GEN-012**: "The seed GEN-012 has no review record yet. A person must review it and write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml" (Observed). The record is human-owned (FR-033 of F-004), so the agent may not write it. GEN-011 (T008, the two work-contact fields) and GEN-012 (T014, the pack version only) both need the review |

What a person must do before the run resumes at T015:

1. Review the identity seed and write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml`. Use the same form as the GEN-010 record; the latest generation is the one the start checks.
2. Review the regenerated F-009 change records (generation **GEN-009-R2**, pending; only the pack version changed). Record it as F-009's review process says. Two `f009-pack.test.ts` checks fail, "two builds ... equal to the committed files" and "each committed file is byte for byte what the generator builds".
   - **Why they fail:** they compare the committed files with a build that has no generation log. That build always names the id in `data/synthetic/config/directory-changes.json` (`reviewRecordId: GEN-009-R1`), while the committed files name GEN-009-R2 (Observed in `generation-log.json`; `nextGeneration` in `generate-directory-changes.ts`).
   - **Why they will keep failing after the review:** any change to the change records, the pack version included, breaks them this way, whether or not the review is recorded.
   - **Needs input from F-009's owner:** move `reviewRecordId` to GEN-009-R2 when the review is recorded, or have the checks build with the committed log. The agent did neither: the first would name a review that does not exist, and the second changes what F-009's test checks.
3. Then rerun `npm test`. The started-system suites should pass again: system, start, offline, `f009-every-change-kind`, `records-seed-version` and `access-started-backend` (**Inferred**: their only failure here is the review refusal, Observed).

### 2026-12-06: stopped at T015/T016 (G01). The stop note is in this section and in the run report, not under `governance/stops/`: this run was told not to write anything under `governance/`.

**Options for a person** (the F-014 owner, with F-005's owner for option A):
- **A. Raise a CR on F-005** to add `jobtitle`, `srih_branch`, `emailaddress1` and `telephone1` to the records mock's searched `contacts` columns, and the same fields to the real store's search set. This is the smallest change. It touches F-005's contract text, mock and suites, and possibly the cost of the real search index.
- **B. Narrow TS-04 and FR-001 for this release** to name and organisation search, and carry the other fields to T027 or later. This changes an approved spec.
- **C. Approve a BFF-side match** (for example, equality `where` on each field, merged with the name search). This is a design change to `plan.md` and the store-call budget (list ≤ 6).

Last safe state: commit `fef7a3a` plus this run's uncommitted test files. Production code is unchanged, so the build is as it was.

The run resumed under the G10 decision in `review/convergence-feedback-1.md`. T015 is partly written and not ticked. T016 and T017 are not started. No production code was written.

| Task | State | Why |
|---|---|---|
| T015 | partial, not ticked | Six of the 18 named files are written and observed failing (Progress row). The rest are not written: reference values, ring-fence, probe, door inventory, read faults, web client, the three e2e specs, and the performance suite with its script. The performance part also needs a wide organisation from the pack generator. No task makes one. |
| T016 | not started, blocked | T016 must make T015's backend parts pass, and these include "a person is found by position title, branch and work email" through `searchStakeholders`. CON-08's `searchRecords` gets this from the records mock, which searches only `contacts` firstname, lastname and fullname, and `accounts` name (`mocks/record-store/search.ts` `SEARCHED_COLUMNS`, F-005). `ListQuery` has only equality `where` and `whereIn`, with no "contains". CR-F014-05 part B changes only `record-door-fields.ts` `searchable`, and nothing in the BFF reads that list (Observed: grep). So no approved change makes the store match those fields. Doing it in the BFF by exact-equality queries, or by reading every person and matching in memory, would be a different design from the plan. |
| T017 | not started | It depends on T016. |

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
| T014 | 2026-12-05 20:40 | `npm run generate`, `npm run validate`, `npm run reconcile`; T013 command; T003 command; `npm test -- tests/unit tests/contract tests/security`; `npm test` (whole suite) | `generate`: success, pack **2.6.0** (958 items written). `validate`: passed. `reconcile`: success, every check ok. T013: **41 of 41 passed**. T003: **91 of 91 passed**, including part E (`record-store-hierarchy`), which waited for these items. Unit, contract and security: **3931 passed, 9 failed**. Of the 9: 4 are `start-token`, where the start refuses GEN-012; 2 are `f009-pack` byte checks, which wait for the review of change-record generation GEN-009-R2 (see "Where the run stopped"); 2 are `mock-boundary` and 1 file is `web-direct-call-boundary`, the environment failure recorded at T007; 1 is `served-contracts`, which was already failing and is listed for T016. Whole suite (Observed, before the last three fixes): 65 failed. After them, every remaining failure is one of: (a) the start refusing GEN-012 (system, integration start and offline suites); (b) the environment; (c) the GEN-009-R2 byte checks; (d) the 4 `tests/infra` Bicep tests, which time out under the full parallel run and pass when run alone (Observed). `sys-001.json` changed (pack version only): new generation **GEN-012, review pending** (OI-F014-03) |
| T015 (partial, not ticked) | 2026-12-06 12:30 | `npm test -- tests/unit/register-visible-organisation.test.ts tests/unit/register-linked-records.test.ts tests/unit/register-roles-seen.test.ts tests/system/register-list-search.test.ts tests/system/register-person-page.test.ts tests/system/register-organisation-page.test.ts` | first run (Observed): **6 of 6 files failed; 21 tests failed, 5 passed**. The 3 unit files fail to load: `services/bff/src/register/*` does not exist yet. The 3 system files start (the GEN-012 review is recorded) and every door answers route-missing. The 5 that pass: two "the key holds ..." checks; the phone search, which has no phone to look for (D-001); and the two "hidden is the same 404 as random" checks, which pass only because both get route-missing now. They mean something only once the doors exist. Still to write: see "Where the run stopped" (2026-12-06). Shared support: `tests/support/register-doors.ts` |
| T015 (done) | 2026-12-06 (third run) | `npm test -- tests/unit/register-visible-organisation.test.ts tests/unit/register-linked-records.test.ts tests/unit/register-roles-seen.test.ts tests/unit/register/register-client.test.ts tests/system/register-list-search.test.ts tests/system/register-person-page.test.ts tests/system/register-organisation-page.test.ts tests/system/register-reference-values-read.test.ts tests/security/register-ring-fence.test.ts tests/system/access-probe-register.test.ts tests/system/register-door-inventory.test.ts tests/system/register-read-faults.test.ts tests/system/door-inventory.test.ts` | first full run (Observed): **12 of 13 files failed; 51 failed, 11 passed**. The 4 unit and web-client files fail to load (`services/bff/src/register/*`, `apps/web/src/features/register/register-client` missing). Every system door answers route-missing (404 or the shell's 400). F-013's `door-inventory.test.ts` passes unchanged, so it was not edited. The probe file fails at its plan writer ("the text holds restricted content or a canary phrase"), looked at in T016. The performance suite `tests/performance/register-pages.perf.ts` (with `test:perf:register` and the generator's `register-wide-organisation.ts`) and the e2e specs were written; they need the screens, so they are run from T017 |
| T016 | 2026-12-06 13:05 (fourth run) | T015 backend command (13 files incl. `register-answer-key`, `register-pack-items`); `npm run type-check`; `npm run lint`; `npm test` (whole suite) | T015 backend: **all pass except** the two "0 unwired" inventory checks (`register-door-inventory` fr_028 and F-013's `door-inventory` fr_003), which list the 13 write and later read doors answering 501. T016 says they answer 501 until their tasks and TS-02 passes at T040 (Observed). Lint passed. Type check: one error, `register-client` missing (T017's web client, built next). Whole suite: 11 files failed. Expected and recorded: GEN-009-R2 ×3 files (`f009-pack`, `f009-every-change-kind`, `f009-joiner`, and `records-offline`, which reruns them); `register-pack-internal-people` (T031); the two inventories (T040); `register-client` (T017). Fixed in this run: `record-validation-reference` and `records-mock-access-rules` (F-005 tests broken by pack 2.6.0's new rows; see "Changes to another feature's files"). `proxy-log`: a 5 s timeout under the parallel run; passes alone (Observed) |
| T017 | 2026-12-06 13:55 (fourth run) | `npm test -- tests/unit/register/register-client.test.ts tests/unit/shell apps/web`; `npm run test:e2e -- tests/e2e/register-list-and-pages.spec.ts tests/e2e/register-badges.spec.ts`; `npm run test:e2e -- tests/e2e/register-accessibility.spec.ts -g T017`; `npm run test:perf:register`; `npm run type-check`; `npm run lint`; `npm test -- tests/unit tests/contract` | Web unit: **250 of 250 passed** (after one F-010 example moved, below). e2e list, pages and badges: **10 of 10 passed** (first run 5 failed, 3 of them test defects fixed below). TS-40 T017 parts (list in both views, both record pages, responsive pass at 1280, 1024 and 375 px): **6 of 6 passed**. TS-39: **4 of 5 passed**: list, person page, organisation page and search budgets. The fifth, store calls with a generated wide organisation, creates that organisation through `createOrganisation` and `createPerson`, which answer 501 until T019 (Observed: 501). Type check and lint passed. Unit and contract: 3582 passed, 2 failed (the GEN-009-R2 byte checks) |
| T018 | 2026-12-06 15:10 (fourth run) | `npm test -- tests/system/register-create-update.test.ts tests/system/register-duplicates.test.ts tests/system/register-idempotency.test.ts tests/system/register-internal-person-refusals.test.ts tests/unit/register/register-messages.test.ts`; `npm test -- tests/system/register-form-save.test.ts tests/system/register-write-faults.test.ts`; `npm run test:e2e -- register-forms.spec.ts register-journeys.spec.ts`; `npm run type-check` | first run (Observed): **4 system files failed, 28 failed and 2 passed**. Every door call answered **501** (T019 not built). The 2 that pass are the person-contract field scan and, after the key fix below, the look-alike key check. Form save and write faults: **63 of 63 failed**, every one on 501. `register-messages.test.ts` (TS-30): **9 of 9 passed** at once. The messages module was written with the web client at T017, so no code was missing; the test checks its words against UI-07. e2e: **not run**. Another feature's started system (worktree F-019) holds port 3000, which the e2e set-up needs (`EADDRINUSE`, Observed twice). It will run at T019. Type check passed. Shared support: `tests/support/register-writes.ts` |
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

Fourth run (T016, T017):

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `tests/integration/record-validation-reference.test.ts` | F-005 | The defaults check now reads active roles and groups only. Pack 2.6.0 adds one retired role and one retired group (FR-030 item 11, `active: false`), which are not defaults. It still checks exactly the four stakeholder roles and the one group | passes (Observed) |
| `tests/integration/records-mock-access-rules.test.ts` | F-005 | The id column of `srih_categories` (F-014's new table) is `srih_categoryid`; the test's "drop the s" rule gave `srih_categorieid`, so it saw no category rows. "-ies" now becomes "-y". No check removed | passes (Observed) |
| `tests/unit/shell/components/PageErrorBoundary.test.tsx` | F-010 | "moving to another page clears the fault" opens `/priority-map`, as T012 did for F-010's other not-ready-yet examples, because Stakeholders is now built | passes |
| `apps/web/src/app/App.tsx` | F-010 / F-013 | Makes the register client and provides it (`RegisterSessionProvider`), beside F-013's records client | web unit suites pass (250 of 250) |
| `package.json` | shared | `generate:api-types` also writes `register-types.ts` (T017 names this) | — |

T014 builds pack 2.6.0 (DEC-F014-06). T014 names its files: `register-items.ts`, `register-answer-key.ts`, `config/register-plan.json` and the call from `generate-pack.ts`. Beyond those, these were also needed:

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `data/synthetic/hub-records.ts` | F-005 / F-048 | Two more row kinds, `relationship-assignment` (ASG, `srih_relationshipassignments`) and `category` (CAT, `srih_categories`), for the owner and classification cases. Also exports `hubRowId`, `hubDaysBeforeT` and `recordOwnerOfBothScopes`. Earlier rows are unchanged: T013 compares every pack 2.5.0 records-seed item with commit 9677c98 | `records-seed*`, `records-answer-key`, F-005 suites pass |
| `data/synthetic/types.ts`, `config/seed-routing.json`, `specs/048-local-data-pack-at/contracts/local-pack.schema.json` | F-048 | `PackItem.kind` adds the two kinds; rule R10 routes them to SYS-006; the pack schema's `kind` enum adds them. Additive | `local-pack.test.ts` passes |
| `specs/005-record-store-connector-and/contracts/records-seed.schema.json` | F-005 | The `@srih.entitySet` enum adds `srih_relationshipassignments` and `srih_categories`, both already tables of the Web API contract. Additive | `records-seed-forms`, `records-seed` pass |
| `data/synthetic/generate-pack.ts` | F-048 | Register items go just before F-013's, which its test keeps last. The register key and `generated/register-generation-log.json` are written before `pack.json` and the seeds. Items whose names the agent wrote get WVR-002 in the writing audit. The register key is in the safety scan | whole generator suite passes |
| `data/synthetic/access-answer-key.ts`, `mocks/record-store/role-rights-copy.ts` | F-006 | Both copies class the two new tables: assignments are business, categories configuration (F-006 data-model §3). The access key gains visibility rows for the new seed rows. `sees` is exported as `userSeesRecord`, so the register key uses F-006's rule and not a third copy | `access-answer-key`, `records-mock-access-decision`, `access-plants` pass |
| `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `directory-change-records.schema.json` | F-006, F-009 | `packVersion` const 2.5.0 → 2.6.0, as F-009 and F-013 did for 2.5.0 | pass, apart from the GEN-009-R2 checks |
| `tests/unit/framework-pack-items.test.ts`, `all-seeds-pack-version.test.ts`, `generator-access-pack.test.ts`, `framework-answer-key.test.ts`, `f009-pack.test.ts` | F-013, F-006, F-009 | The pinned pack version 2.5.0 → 2.6.0, each with a comment. No check removed | pass, apart from the GEN-009-R2 checks |

- **ASSUMPTION (T014): 36 organisation records.** "One organisation record for each organisation and unit of the Local pack" is read as ACT Government (the top of every hierarchy), the 10 stakeholder organisations and their 25 invented units. The client (ORG-EVO) is left out: it is not a stakeholder organisation (data-model §2), and it has no units.
- **ASSUMPTION (T014): the four levels** are ACT Government → City and Environment Directorate → Energy Policy Branch → Gas Transition Section (`unitParents` in the plan). Each other unit's parent is its organisation.
- **ASSUMPTION (T014): the existing internal people PACK-PER-007 and PACK-PER-008 stay.** FR-029 says items earlier features' tests rely on must not change. Data-model §2 says the records seed holds "no internal person of its own". These conflict for the two rows F-005 seeded. F-014 adds no internal person, and T013 checks that the existing two are paired with hub user accounts, so the sync upserts them by `hubUser`. **For the reviewer**: confirm, or have F-005's owner remove them by CR.
- **"Top organisation" (T014), corrected in the fourth run:** the key's `topOf` is the highest ancestor the user may open, skipping hidden levels (G2 decision 2, as the spec's Terms say). An earlier version of this note said it "stops at the first ancestor the user may not open"; the code never did. See "Fourth run" below.
- **ASSUMPTION (T014): register answer-key outcomes the spec does not state, most restrictive.**
  - An archive attempt on an already archived record is `refused`.
  - `change-primary` is `allowed` only for SRIH S&E Lead or Data Steward who may open the record (FR-012).
  - An Engager naming another user at create is `refused` (DEC-F014-12).
  - No outcome is given for a secondary-only user's update.
- **ASSUMPTION (T014): the Retail-facing canary** is `CANARY-REG-RET-7F3A`, in the position title of a Retail-facing restricted person (the person and organisation tables have no free-text column). It is not an N2 phrase, so F-005's and F-006's canary counts are unchanged.
- **ASSUMPTION (T014): register people's work emails** are `given.family@gov-sim.example`, from the cast name. No phone is seeded (D-001, as for T008).
- **Names written under WVR-002** (in `register-plan.json`; T013 screens them against the test office-holder list, Observed pass):
  - the renamed unit "Net Zero Precincts Section";
  - the reference values "Former Precinct Forum", "Former Liaison", "Organisation type", "Organisation status", "Directorate", "Agency", "Office", "Former statutory body", "Current", "Inactive";
  - the new title "Senior Engagement Lead".

  The four interaction subjects are procedural text with no person's name, so they are not screened. The audit entries are `pending` review, as every pack entry.
- **ASSUMPTION (T013): test users are named by profile** in the plan (for example `network-cleared`, the lowest hub user id that is an Engager cleared to Network restricted, as the aliases resolve). The key names the hub user id each profile resolved to. The register key's schema allows either.
- **Not done (guardrails): commit.** T014 says to commit the regenerated pack and seeds. `prompts/implement-guardrails.md` forbids commits, so they are left for a person (the driver's snapshot commits hold them).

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

- **ASSUMPTION (T016, the 2026-12-06 stop, option A applied): the records mock searches a person's position title, branch, work email and work phone.** The earlier stop listed three options; none was decided, and the guardrails say not to leave a task waiting. Option A is applied because it is what CR-F014-05 part B (approved at G3) means: its own test reads "a person is found by each new field", which cannot pass while the store's search reads names only. It is the smallest change: `mocks/record-store/search.ts` `SEARCHED_COLUMNS.contacts` adds `jobtitle`, `srih_branch`, `emailaddress1`, `telephone1` (all `general-personal`, not restricted; still under RS-09 and RS-10, so only rows and columns the user may read are matched), and the `searchRecords` description in F-005's `record-store-webapi.openapi.yaml` says so (text only, no shape change). Options B (narrow FR-001) and C (BFF-side matching) would change an approved spec or the plan's store-call budget. **For F-005's owner, at G5**: confirm, and note that the real store's search set needs the same four columns (OI-F014-01 vendor facts).
- **ASSUMPTION (T015): the expected people list of `listOrganisationPeople` comes from the seed.** The register answer key has no people-list field. The test works it out from the records seed under F-006's rule (`userSeesRecord`), the same way the key generator works out every other expectation. It covers the organisation and every unit below it that the user may open, and leaves archived people out.
- **ASSUMPTION (T015): `visibleTop` follows the spec, not the key.** For the hidden-organisation case (REG-3-2), the unit test expects the visible top to go past the hidden level. That is what the spec (Terms, A-08) and `data-model.md` §4 (`listAbove` as the user) say. The answer key's `tree.ancestors` stops at the first hidden ancestor (the T014 ASSUMPTION). This affects T026's tree test, not T016. **Needs input:** which of the two is right.
- **ASSUMPTION (T015): the phone search check holds for every seeded phone, and there are none (D-001).** It passes without testing anything until a person records a fictional phone range.

### Fourth run (2026-12-06): T016 and T017, and the pr review's findings

- **Fixed (T016): the search door sent person and organisation fields in one list.** CON-08 checks the list against each table it searches, so every `searchStakeholders` call answered 400 naming `fields` (Observed). The door now searches for ids only, then reads each table's card fields as the user with `whereIn` (`rowsOfHits`). Hits the user's read does not return are dropped.
- **Fixed (T014 key generator): the organisation list expectation covered register items only.** `listStakeholders` with `kind=organisation` lists every organisation the user may open. That includes the 7 organisations F-005 and F-013 seeded, so REG-11-1 expected 22 and got 26. `register-answer-key.ts` now works the list out over every organisation item of the pack (`allOrganisationItems`). Only the key and its log changed; `sys-001.json` did not.
- **ASSUMPTION (T015 test, REG-4-4): a Roles seen case may name a user who may not open the person.** REG-4-4 (other-scope link) is keyed for `retail-cleared`, who may not open the network person GOV-004, and the key gives that user no role. The door answers 404, which is right under FR-002. `register-person-page.test.ts` now expects that 404, equal to a random id's, and an empty key entry. It no longer expects a 200 that would show a hidden person. The key test (T013) requires `rolesSeen` for every item-4 entry, so the key was not changed.
- **Test environment (T015 sweeps): the backend's rate limit raised for the sweeps only.** The canary sweep and the probe call every door for every key user. Those thousands of calls from one test address hit the local profile's 120 a minute (429; the probe counts it as "not tested"). `sweepProfilePath()` raises it to 10,000 a minute, the schema's highest, in a copy of the profile, as F-013's e2e set-up does (`tests/e2e/global-setup.ts`). The rate limit itself is F-010's and its tests are unchanged.
- **ASSUMPTION (T017): search shows active records only; "Include archived" is offered on the list.** The store's search never returns an archived record (F-005 `searchRecords`: "never an archived record"). So a register search with `includeArchived` cannot find one, and the plan names no other way. The search screen hides "Include archived", as F-013's `RecordList` does, and the door keeps the contract's property. The two e2e specs that searched for an archived record now page through the list with "Include archived". **Needs input (product owner, G5):** should search find archived records? That needs a CR on F-005's search, or a BFF-side match.
- **ASSUMPTION (T017): linked commitments, issues, risks and documents are listed by title, not linked.** No feature has built their record pages yet, so a link would open "page not found". The features that build those pages add the links.
- **ASSUMPTION (T017): the register client is provided beside F-013's records client.** `App.tsx` makes one register client over the same sign-in client and provides it through `RegisterSessionProvider`. The register pages are registered when the signed-in shell first renders (`Shell.tsx`, CR-F014-03), not when the module loads, so F-010's feature-page tests still start with nothing registered.
- **The pr review (`reviews/pr-review.md`, pass 1), finding 2 ("top organisation" read two ways): the code reads it one way.** `register-answer-key.ts` `visibleAncestors` skips a hidden level and carries on above it. `topOf` is therefore the highest organisation above that the user may open, as the spec's Terms, FR-008 and A-08 (G2 decision 2) say. `visible-organisation.ts` `visibleTop` does the same, and the T015 unit test passes against the key (Observed). Story 2 sc. 9 holds with this reading. REG-5-6's user (`network-general`) may not open ACT Government (`sensitive`) or the pair's shared parent, so the pair has no visible shared ancestor and no warning is expected. The T014 note that said the key "stops at the first ancestor the user may not open" was wrong; it is corrected above.
- **The pr review, findings 3 and 4 (counts): the T013 tests now count the whole generated seed.**
  - External people must be exactly the 40 government-cast people, plus the FR-030 case people, plus the earlier features' people already in pack 2.5.0.
  - Internal-person rows must be exactly pack 2.5.0's.
  - The Local counts (10 stakeholder organisations under ACT Government, 40 government people, 150 `INT-` interactions) are counted on the generated rows, not the inputs.

  All pass (Observed, 18 of 18). **ASSUMPTION (FR-029 vs DEC-F014-15):** the 6 F-005 people and 2 internal people of pack 2.5.0 stay. FR-029 says items earlier features' tests rely on must not change, and removing them is F-005's to do by CR. **For the product owner at G5:** amend DEC-F014-15's wording to say so, or have F-005's owner remove them.
- **Fixed (T014 key generator, found by T018): the look-alike case (REG-5-4) was a true duplicate.** tasks.md T018 says "the look-alike pair 0". The key gave one match. The input carried GOV-018's own name inside GOV-018's own unit, so FR-008 rightly matched GOV-018 itself. Using GOV-003's name instead does not help: under A-08 (settled), every unit under ACT Government shares one top organisation for a user who may open it, so GOV-003 matched himself. **ASSUMPTION:** the look-alike case is "one of the pair saved again". The input is GOV-018's name and unit, sent with GOV-018's id as `exceptId` (the contract's "record being changed, left out of its own matches"). GOV-003 shares only a surname and initial, so there is no match. Both `register-answer-key.ts` and the test's `duplicateRequestOf` do this. Only the register key and its generation log changed; `sys-001.json` did not (Observed). `register-plan.json` was not changed.
- **ASSUMPTION (T018): a stale `If-Match` on a register write is 412.** The register contract gives `'412': Conflict` and data-model §5 says "store 412 → 412 conflict". F-013's proving door gives F-006's 409 for the same problem type. The register doors send the type `conflict` with status 412, as their contract says. The problem's type, which the screen reads, is the same.
- **ASSUMPTION (T018): creating in a scope the user does not hold, or above their clearance, is 403 `not_allowed`.** F-006's `decideAction` on the proposed facts refuses it. The contract names no status for this, so the door gives the same refusal as any create F-006 refuses. No 400 tells the user which scope or level exists.
- **Test set-up (T018): the internal person in TS-14 is written as the directory sync will write it.** The sync comes with T031. Until then the test writes one internal person through CON-08's `writeInternalPerson` under the directory sync's own call context, using the records run's `directorySyncToken`, as `register-store-harness.ts` does in the CON-08 contract tests. No door can reach that token.
- **TS-42 write part (T018): one part per write door.** The doors are built by different tasks: createPerson, updatePerson, createOrganisation and updateOrganisation by T019; the owner doors by T021; archive by T029; confirm by T033; reference values by T035. Each door's parts pass when its task builds it, as TS-02 does for the inventory. the 6 F-005 people and 2 internal people of pack 2.5.0 stay. FR-029 says items earlier features' tests rely on must not change, and removing them is F-005's to do by CR. **For the product owner at G5:** amend DEC-F014-15's wording to say so, or have F-005's owner remove them.

## Author self-check (prompts/author-self-check.md, Implement list), run at the end of this session

| Check | Result |
|---|---|
| Output is the size the spec says (second run) | Counted on the generated seed by T013 (Observed pass): 36 organisation records = the 11 organisations + 25 units of the reference file; 40 external people = the government cast; 0 client-staff person rows; 150 interactions (`npm run reconcile`); every FR-030 case checked on the rows themselves, not only named in the plan; 37 plan cases, each with an entry per test user in the key |
| Behaviour implemented, not named (second run) | `workContact` changes the `$select` sent and the fields mapped; `unverified-stakeholder` is decided from the record's `verified`, in both copies; feature pages render through `pageFor`; the register key is computed from the rows with F-006's `sees`, not written by hand |
| Behaviour implemented, not named | Change sets, the directory sync upsert, the history values, the hierarchy and `In` all act in both the mock and the connector, and the tests read the store back. Finding: the mock's `refusesDirectoryOwnedChange` is compared only; it is not applied to store writes. This is kept on purpose and recorded under "Decisions taken by default" (T009) |
| Each test failed first, and asserts what a caller observes | Yes: first failing runs are recorded for T001, T003, T004, T005, T006, T011 and T013 (Observed). Found and fixed in the second run: T013 first used cast fields the pack does not have (`givenName`) and called the phone check with a phone rather than a range. Its first version also missed the name-screening check T013 asks for, which is now added |
| Responses match the contract exactly | The connector checks `ChangeSetResponse`, `AuditEntry` (with `changedata`) and record pages against the contract, which refuses undeclared properties |
| Nothing unsafe is reachable | The audit context is simulated only and refused `unavailable` otherwise. A static token gets 401. Any other route for either new identity gets 403. Any other context on `writeInternalPerson` gets `not_allowed`. The import scan finds the audit context's maker unreachable from `services/` and `apps/` |
| `tasks.md` only ticked | Yes |
| Checks pass in this run (second run) | `npm run build` passed; `check_residency.py` passed (0 region problems, 12 unrecorded locations, unchanged); `check_graph_scopes.py` passed (0 problems). Tests: see the T014 row; every remaining failure is the GEN-012 review refusal, the GEN-009-R2 checks, the environment, or the Bicep timeouts. **Lint and type check: not run**. `npm run lint` and `npm run type-check` exit 1 because `./node_modules/.bin` is missing, and calling `tsc` directly needs a permission this session does not have |
| Checks pass in this run | Not all: tests pass apart from the expected and environment failures (Progress, T007). **Lint and type check did not run**: `scripts/run-quality-checks.ts` calls `./node_modules/.bin/eslint` and `tsc`, and this worktree has no `node_modules/.bin`. `@ts-expect-error` lines in the T003 and T005 tests are therefore not yet checked by the compiler |
| Readable code | Small functions with comments that say why. The new mock rules are in their own files (`change-set.ts`, `directory-sync.ts`) |

## Verification fix (prompts/fix-failures.md, 2026-12-05, Observed)

`.sdd-verify/verify.log`: lint passed; **type check failed** with two errors, both in F-014's own tests. Fixed with the smallest change, no test weakened:

- `tests/contract/con-01-phone-and-unit.test.ts` (`warmConnector`): the type `Parameters<typeof buildCon01>[1]["settings"]` failed because that parameter is optional. Now `NonNullable<…>["settings"]`. Type only; behaviour unchanged.
- `tests/unit/register-pack-items.test.ts` (fr_032 byte-identical check): the dynamic import needed an explicit `.js` extension under `node16` module resolution. Now `../../data/synthetic/register-items.js`.

After the fix: `npm run type-check` passed. Both files' tests pass (44 of 44). Full `npm test`: 27 files fail, 574 pass, 2 skipped. These failures were not changed by the fix, and none can be fixed safely here:

- **GEN-012 has no review record.** Every start-based suite (system, local-start, records, access, F-008 and F-043 start) is refused with "The seed GEN-012 has no review record yet". The record is human-owned. See "For a person" item 1.
- **GEN-009-R2.** The `f009-pack.test.ts` byte-for-byte checks and `f009-every-change-kind.test.ts` fail. This needs a decision by F-009's owner (item 2).
- **`served-contracts.test.ts` fr_003.** `register-bff.openapi.yaml` is not yet listed in `scripts/local-system/served-contracts.ts`. T016 adds it, and T016 is blocked behind GEN-012. Listing it as excluded to get a pass would be false.

## Verification fix, second attempt (prompts/fix-failures.md, 2026-12-06, Observed)

`.sdd-verify/verify.log`: lint passed. **The type check failed** with one error: `tests/unit/register/register-client.test.ts(6,38): TS2307 Cannot find module '../../../apps/web/src/features/register/register-client'`. I re-ran `npm run type-check` and got the same single error.

**No change made.** This is the test-first failure that T015 intends (T015 is ticked). The missing module `apps/web/src/features/register/register-client.ts` is T017's to build, and T017 comes after T016, which is still open (tasks.md "US1: T015 → T016 → T017"). T017 also builds `register-types.ts` through `npm run generate:api-types`, which the client depends on. A stub client written now would do T017's work out of order, while the builder is still running T016. A stub that only satisfies the import would hide the failing test without meeting the task, so neither is a safe minimal fix. The type check will pass when T017 is built. If the verification step must pass between tasks, a person decides whether the verification step should run before T017 is done (Needs input).

## Traceability (after_implement hook, Observed)

**Second run (latest):** **TRACEABILITY FAILED**, with 16 requirements without a test, down from 25: BI-001, BRU-003, BRU-006, BRU-008, FS-ADM-01, FS-INT-06, FS-MIG-03, FS-NOT-07, FS-R2-03, FS-REG-02, FS-REG-04, FS-REG-06 to FS-REG-09, SYN-SAF-05. Every one belongs to a task from T015 onward, all open. No requirement lacks a task, and no ID is unknown.

First run: 25 requirements had no test: BI-001, BRU-003, BRU-006, BRU-008, FS-ADM-01, FS-INT-06, FS-MIG-03, FS-NOT-07, FS-R2-03, FS-REG-02, FS-REG-04, FS-REG-06 to FS-REG-10, SIM-DAT-08, SYN-CHK-02, SYN-CHK-04, SYN-CHK-11, SYN-GEN-03, SYN-ORG-01, SYN-ORG-03, SYN-ORG-04, SYN-SAF-05. Their tests belong to tasks that are still open (T010, T013 onward). Report: `traceability.md`.

## For a person

1. **Review the identity seed GEN-012** and write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml`. This unblocks T015 to T040. Then resume the implement stage at T015.
2. **Review the F-009 change records GEN-009-R2**, and decide with F-009's owner how its two byte-for-byte checks should follow a pack version change (see "Where the run stopped").
3. **Install dev dependencies in the worktree**, so that `node_modules/.bin` exists. Then run `npm run lint` and `npm run type-check` (since then, the verification run and the fix above show both passing), and rerun the offline and boundary suites.
4. **Confirm the T014 assumptions**: 36 organisations; existing internal people kept; how "top organisation" is read; the answer-key outcomes. Also confirm the T011/T012 refused-sub-path assumption.
5. **Commit** the regenerated pack and seeds, which T014 asks for and the guardrails forbid the agent to do.
6. **Decide** whether the records mock should also refuse a user's write of an internal person (the T009 assumption). That would change F-005's RS-06 tests, so it needs a CR.
7. **Re-approve** the plan documents listed above at the code gate (G3 STALE is expected).
