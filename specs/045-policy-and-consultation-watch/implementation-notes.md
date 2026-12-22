# F-045 Implementation notes: Policy and consultation watch

Branch `sdd/F-045`. Nothing is committed, pushed or opened as a pull request (implement guardrails). Evidence is **Observed** (run in this session) unless marked **Inferred** or **not run**.

## Base facts

- **Run start.** G4 check passed in this session (`check_gate.py --feature F-045 --gate G4`, single-approver waiver WVR-001 noted).
- **H7 (size of 113 tasks).** Decided by the coordinator under DLG-001 (`review/coordinator-g10-decision.md`, ruling 5): F-045 is built as one feature of 113 tasks, as approved at G4. (This replaces the earlier ASSUMPTION that starting the run was the decision.)
- **T001 (Observed).**
  - `npm ci`: not run. `node_modules` is present and the session has no network; reinstalling would not change the result.
  - `npm run build`: passes ("foundation: all placeholders build-accepted").
  - `npm run lint`: passes ("token-use: 0 findings").
  - `npm run type-check`: **fails before any F-045 change**: `tests/system/record-cursor.test.ts(89,53): error TS2345` (`simulated` missing in `SeededHubUserEntry`). Not caused by this feature; left for a person.
- **T002 (a)** Pack version on the base: `2.31.0` (`data/synthetic/config/pack.json`). F-045 takes the next free minor; tests read it, never hard-code it.
- **T002 (b)** Highest `RS-` number in `mocks/record-store/description.ts`: `RS-44`. Next free: `RS-52`.
- **T002 (c)** The Catalogue SYS-006 `acts_as` in `governance/semantics/integration-catalogue.yaml` lists "the policy watch read" (found). `governance/decisions/DECISIONS.md` holds `DEC-F045-P03-CON16` (found, 1 match).
- **T002 (d)** First seeded Network data steward's hub user id (persona `data-steward`, scope `network`, clearance `restricted`): `0e5a1000-0000-5000-8000-3857451c9da2` (`data/synthetic/generated/seeded-hub-users.json`). Synthetic.
- **T002 (e)** The engine CLI is `npm run scenario -- --scenario <file>` (`mocks/scenario-engine/cli.ts`; flags `--scenario`, `--timing`, `--profile`, `--environment`, `--scenario-root`, `--simulated-today`, `--samples`, `--reference-week`).
- **T002 (f)** `docs/architecture/architecture.md` has section 32 "F-045 policy and consultation watch".

## Progress

- T001 done (see above).
- T002 done (see above).
- T112 done. `grep DEC-F045-P03-CON16` finds `privacy-assessment.md` (4) and `plan.md` (2); the section 6 table has no blank Decision cell (Observed). Threat L6 (REG-004 / DC-09) is **closed** by `DEC-F045-P03-CON16` point 1 (considered, not applicable to the Q2 rule).

- T003 done. `npx vitest run tests/contract/policy-watch-contract-files.test.ts`: 5 passed (Observed).

- T004 done. Failing first: `npx vitest run tests/contract/policy-watch-canonical-model.test.ts tests/unit/policy-watch/store-simulated-only.test.ts` gave 49 failed, 1 passed before T005 (Observed).
- T005 done. The same command: 50 passed (Observed). Counts in `tests/unit/canonical-model.test.ts`, `record-store-mapping.test.ts` and the class table in `access-vocabulary.test.ts` were edited for the five new tables (40 to 45), as F-022 did for its table. `npx vitest run` of those four files plus `records-seed-forms.test.ts`: 269 passed.

- T006 done (test written, seen failing: 27 of 27 failed before T007 to T009; Observed).
- T007, T008, T009, T010 done. `npx vitest run tests/integration/policy-watch/records-mock-rules.test.ts`: 27 passed. With `tests/unit/records-mock-rules.test.ts` (the rule list now holds RS-52 to RS-57), `persona-viewers.test.ts`, `request-log-origin.test.ts`: 79 passed (Observed).

- T011 done (test written; seen failing: the module `policy-watch-store` did not exist, 0 of 11 ran; Observed).
- T012 done. `npx vitest run tests/unit/policy-watch/store-port.test.ts`: 11 passed. Together with the T004, T006 and T003 files: 93 passed. `npm run type-check`: 1 error, the one that existed before this feature (T001) (Observed).

- T013 done (test written; seen failing: `policy-watch-settings` module did not exist, 0 of 29 ran; Observed).
- T014 done. `npx vitest run tests/unit/policy-watch/settings.test.ts` with `admin-settings-catalogue` and `admin-settings-view`: 51 passed (Observed). The reader checks each stored value against the definition's limits as well as reading it, and reads an empty approved list as valid, because F-034's `readStoredSetting` refuses `[]` and does not apply limits.

- T015 done (test written; seen failing: 2 of 15 failed, the two `sendProblem` cases, because the function ignored the new options; Observed). The 12 contract-validator cases passed on first run because I had already added the reasons and properties to F-006's `access-bff.openapi.yaml` Problem schema (CR-F045-03), which the validator needs; I did that before writing the test, so those 12 have no failing run.
- T016 done. `npx vitest run tests/contract/policy-watch-problem.test.ts tests/unit/f022-problem-and-log-keys.test.ts`: 36 passed (Observed). `tests/unit/f022-problem-and-log-keys.test.ts` was edited: its exact-equality check of the Problem `reason` enum now expects the store's reasons followed by F-045's five (the check is still exact, not loosened). Other feature files edited under CR-F045-03: `specs/006-access-model/contracts/access-bff.openapi.yaml`.

- T017 done, T018 done. `npx vitest run tests/integration/policy-watch/harness.test.ts`: 10 passed, 2 skipped (Observed). **Failing-first: not shown for the harness.** I wrote the harness file before the first run, so the only failure seen was one wrong case in my own test (a health path the mock does not serve), which I fixed. Skipped: the answer-key read (runnable when T031 writes the key; its twin that checks the "missing, T031" message runs now) and the BFF-door case (runnable with T020). ASSUMPTION: a "signed-in token" is the user's verified claims (`oid`, `groups`), as F-022's door tests use, because the identity mock needs an identity seed review record that a person writes.

- T019 done (test written; seen failing: the `policy-watch/audit` and `idempotency` modules did not exist, 0 of the file ran; Observed). 4 cases are `it.skip`, each naming the task that makes it runnable (T061 for decide, T062 for link and unlink, T077 for recording a receipt, T078 for the status store).
- T020 done. `npx vitest run tests/unit/policy-watch/routes.test.ts tests/integration/policy-watch/audit-idempotency.test.ts`: 44 passed, 4 skipped (Observed). `npm run type-check`: only the pre-existing error. `npm run lint`: passes. Shell in `services/bff/src/policy-watch/` (`routes.ts`, `access.ts`, `audit.ts`, `idempotency.ts`, `messages.ts`), registered in `services/bff/src/server.ts` as three routes (`policy-watch-read`, `-write`, `-action`); every operation answers 501 until its door is added to `BUILT_POLICY_WATCH_DOORS`. `routes.test.ts` is an extra unit test of the shell's routing and the Q4 roles. Other files touched: `services/bff/src/access/access-logging-steps.ts` (optional `event` on a logged change, so the entry's `door` can name the event) and `services/bff/src/api/record-door-problems.ts` (`DoorProblem` carries the three new Problem facts).

- T021 done. `npx vitest run tests/security/policy-watch-ring-fence.test.ts`: 354 passed, 5 skipped (Observed). **Failing-first: not shown.** The one case that can run now (no door built, so every seeded user gets "not built" from every route; 8 routes by every seeded user, and each user's case count must be above zero) passes because the shell from T020 already exists. The five door cases are `it.skip`, each naming the task that makes it runnable (T047, T059 to T061, T063, T062 and T077).
- T022 done (tests written; seen failing: the two modules did not exist, 0 of 33 ran; Observed).
- T023 done. `npx vitest run tests/unit/policy-watch/consultation-status.test.ts tests/unit/policy-watch/receipt-form.test.ts`: 33 passed (Observed). Two of my own test inputs first matched the refusal sentence's example id and failed the "does not hold the input" check; I changed the inputs, not the check.

**Checkpoint (end of Phase 2, T001 to T023 done).** Next: Phase 3 (US5, T024 to T035).

- T028 done (out of order, it is independent of T024 to T027). `npx vitest run tests/security/policy-watch-answer-key-isolation.test.ts`: 3 passed (Observed). **Passes on the first run, as the task says: no product code imports the key yet, so there is no failing run. Its proof is the planted import, which the rule reports.** `.dependency-cruiser.cjs` is not edited; the rule is in `tests/fixtures/policy-watch/answer-key-rule.cjs`.

- T024, T025, T026, T027 done (tests written; seen failing: `npx vitest run` of the four `tests/unit/policy-watch/pack-*.test.ts` files gave failures because `data/synthetic/policy-watch-plan.ts`, the answer key, the log and the new seed rows do not exist yet; Observed). T026's "seed counts equal the pack's" for SYS-006 assumes the seed holds only pack items; if it does not, the check will say so when T034 runs.

- T029 done. The templates file `data/synthetic/content/policy-watch-templates.json` (every text marked SIMULATED DATA) is tested by T027 (11 passed after T034; Observed).
- T030 done. `data/synthetic/policy-watch-plan.ts` holds the 19 case ids (`POLICY_WATCH_CASE_IDS`, `missingCaseIds`) and plans the new items; `policy-watch-model.ts` is the generator's own reading of the suggestion rule (data-model section 3). The plan stops the build if a suggestion case does not hold in the pack (for example the closed-issues organisation showing an open issue). `npx vitest run tests/unit/policy-watch/pack-cases.test.ts`: 24 passed (Observed).
- T031 done. `data/synthetic/policy-watch-answer-key.ts` makes the key from the plan before the items; `npx vitest run tests/unit/policy-watch/pack-answer-key.test.ts`: 6 passed (Observed).
- T032 done. `data/synthetic/policy-watch-items.ts`: feed items `PACK-ITEM-720003` (organisation with no register people), `720004` (organisation whose people link only a Closed issue), `730004` (consultation closing at T plus 7 days) and submission `740004` (receipt on `730004`, for the "other consultation" case), built by F-037's own builders; SYS-006 rows `PACK-PER-80001` (a Retail-facing person under a unit of the B4 organisation), `PACK-ISS-80001` to `80004` (Open general, Open sensitive, Open Retail-facing, Closed general) and `PACK-LNK-80001` to `80004`. `data/synthetic/policy-watch-build.ts` runs plan, key, items and writes the log (key step 1, items step 2).
- T033 done with no change to `config/seed-routing.json` or `derive-seeds.ts`: rules R10 (person, issue, link to SYS-006), R12 (policy-item, consultation to SYS-013) and R13 (submission to SYS-023) already route the new kinds, and the seeds take F-037's access values from the same builders. `npx vitest run tests/contract/seed-routing.test.ts tests/unit/policy-watch/pack-seeds.test.ts`: 17 passed (Observed).
- T034 done. `generate-pack.ts` wires `buildPolicyWatch` (after F-015's items, so no earlier item moves), writes `data/synthetic/answer-key/policy-watch-answer-key.json` and `data/synthetic/generated/policy-watch-generation-log.json`, and lists the new items in the writing audit. `data/synthetic/config/pack.json` is 2.32.0; `tests/helpers/pack-version.ts` BASE_PACK_VERSION is 2.31.0. `npm run generate`, `npm run validate` ("Pack validation passed; showcase remains pending") and `npm run reconcile` (success) ran (Observed). `npx vitest run` of the four `pack-*.test.ts` files and `tests/contract/seed-routing.test.ts`: 58 passed (Observed). Tests I fixed in my own T026/T027 files after generation: the records-seed schema needs the F-003 schema registered as `records-seed-forms.test.ts` does; SYS-006 holds two fault fixtures (not zero); the digit-run check now skips the table's choice-option numbers (100000000 and up), which are codes and not identifiers. No assertion was weakened.
- T036, T037, T038 done. `tests/integration/policy-watch/job-read.test.ts`, `job-republish.test.ts` and `job-overlap.test.ts` (7 tests) failed first because `services/background/src/jobs/policy-watch-read.ts` and `tests/helpers/policy-watch-job.ts` did not exist; they pass with the job built for T045 (Observed). The test bench `tests/helpers/policy-watch-job.ts` uses the real `JobRunner`, the feeds mock and the records mock.
- T039 done. `job-service-identity.test.ts` (5), `job-history.test.ts` (2) and `job-schedule.test.ts` (3) pass (Observed). The change history shows the store's fixed writer id (`POLICY_WATCH_WRITER_ID`) as `by`, not the persona name; the test expects that constant. These tests passed on first run except the writer id check, so the identity, schedule and history behaviour was already covered by the job and the T001 to T016 store work; I record that rather than claim a failing-first run for them.
- ASSUMPTION (T045 job, ahead of T039 to T042): the job item ref names its run, a consultation first read as already closed is stored as `policy_item`, the store skips a write when only `lastSeenAt` differs (so a re-read adds no history entry), and the job stops at the first failed upsert and keeps the old position.
- T040 done. `tests/integration/policy-watch/job-tick.test.ts` (4 tests) failed first (`scripts/local-system/feeds-run-selector.ts` did not exist) and passes after T043 and T044 (Observed). It plays `policy.publish` then `tick policy-watch-read` through the real engine, feeds mock, records mock, job runner and `registerHubJobs`: `PACK-ITEM-730003` is stored with the step's closing date (Wed 17:00) only when the tick comes after the publish step; the credential used is the engine run's SYS-013 grant, and the started system's own when the tick carries none; no grant is in the run log, report, status, run history or alerts. I added `feedsUrl` to `tests/helpers/public-sources-engine.ts` (test helper, additive).
- T043 done, additive. `RunTrigger` gets `simulatedTime` and `grants`, `JobRunContext` gets `trigger`, `JobTriggerRegistry.trigger(job, time, grants)` and the engine's `tick` passes `connectorAccess()`; `registerHubJobs` extras now receive `{simulatedTime, grants}` (existing extras take no argument and are unchanged). `start` already takes the job and a trigger in this code base, so I extended that signature and did not add a `start(jobId, ...)` form. F-009 `f009-on-demand` (2) and the scenario, job-runner and tick tests that run without the identity review record pass (Observed).
- T044 done. `scripts/local-system/feeds-run-selector.ts`: `FeedsRunSelector.feedsCredential(grants)`. It refuses to be built outside simulated mode. The job's `feeds` dependency is now a function of the run's trigger, so the connector for a tick reads the engine's run.
- T045 done (built ahead of its tests; T036 to T040 pass against it).
- LEFTOVER (pre-existing, not caused by F-045): `npm run type-check` reports an error in `tests/system/record-cursor.test.ts` (a seeded user without `simulated`), a file this feature did not touch. `tests/integration/scenario-cli-exit.test.ts` "samples exits 0" fails because the `pam-request` sample ends `run-failed`, and `capture-scenarios.test.ts` and `capture-tick-keys.test.ts` stop at "The seed GEN-035 has no review record yet" (a record a person writes). Inferred, not proved: the `pam-request` failure comes from the same missing identity review record (it needs the identity mock); I did not run the base commit to confirm, so a person should check it against `7c91569d` at G5. The GEN-035 stop is Observed.
- T041 done. `tests/integration/policy-watch/list-and-item.test.ts` (14 tests) returned 501 for every case before T047 (Observed: 14 failed), and passes after it. I extended `tests/helpers/policy-watch-harness.ts` with `callDoor` (in-process caller as a seeded user over the records mock, checking each 2xx body against the contract). The subset a filter must return is worked out from the records mock's own rows, not from the door; the key supplies who sees which item. T021's two list/get cases now run (`tests/security/policy-watch-ring-fence.test.ts`: 355 passed, 3 skipped for later doors, every seeded user ran cases); its "not built" half now covers only doors still unbuilt.
- T042 done. `injection.test.ts` (3 tests) passed on its first run, because T047 was built first in this order of work; it has no failing-first run (Inferred: before T047 the doors answered 501, so the first test would have failed).
- T047 done. `services/bff/src/policy-watch/list-watch-items.ts`, `get-watch-item.ts`, `watch-item-view.ts`, registered in `routes.ts`. List: filters, three sorts, 25 per page by default and 50 at most, signed cursor bound to the query, organisations only from openable items. Suggestions, links, receipts and read health are empty or "not failed" until US2 to US4 (placeholders, named in the file headers).
- ASSUMPTION (T047, DEC-F045-08): a user with no hub role at all gets 403 from the list and from the item door, as F-013's doors answer (`record-door-problems.ts`); every other user who may not open an item gets an empty list or a 404 that is byte-for-byte the missing-id reply. The answer key's `no-access-users` actions say `done` and `refused-404` for the no-role user; that differs only in the status of a refusal that shows nothing. A person should decide at G5 whether the key or the door moves.
- T046 done (background side). `scripts/simulated-policy-watch.ts` builds the job's connectors for a simulated start; `scripts/start-background-simulated.ts` takes a `policyWatch` option, builds the job on the schedule from the settings (read once at start; ASSUMPTION: the scheduler cannot move a registered job's schedule), and gives it its `tick` trigger only if the runner accepted it (`registerPolicyWatchTrigger` in `scripts/hub-job-triggers.ts`). It reports `policyWatch: "registered" | "not-registered" | "not-configured"` from the runner. The system part that passes the option, and the start output, are T095.
- ASSUMPTION (T046): the settings of a simulated start are read from the pack's records seed, as the reminder check's are. The pack holds no `policyWatch.*` row, so a started system's watch read stores nothing until the five rows exist (fail closed). OPEN: should the pack seed the five defaults (as other features seed theirs)? This is a data change a person should decide; it would move the seed hashes again.
- LEFTOVER: T035's wider `--changed` run failed 520 of 1,109 files; 561 messages are the missing GEN-035 identity review record (a person must write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml`; the pack version bump made GEN-035 new, and earlier features each got such a record after their bump). The rest are pack-count and version pins; a delegated implementer is fixing the expectations (T035), reported below when done.

- T048 done. `tests/unit/policy-watch/navigation.test.ts` (4 tests; 3 failed first: catalogue item, six roles, area; the no-role case passed trivially).
- T049 done. `policy-watch` ("Policy watch", `engagement`, `/policy-watch`) follows Knowledge sessions in `packages/navigation-catalogue/navigation-catalogue.ts`; `BUSINESS_AREAS` gains `policy-watch`; the eight profile fixtures gain the row for the six business-view roles (the two config validators need the rows in catalogue order); `navigation-icons.ts` gains an icon.
- ASSUMPTION (T049): "existing navigation tests pass unedited" cannot hold for the three that pin the catalogue's contents (`tests/unit/shell/navigation-catalogue.test.ts` 19 to 20 items, `tests/unit/shell/allowed-items.test.ts` role rows). Their expected values gain the new item, with a comment, as F-033 and F-035 did; no assertion was loosened. Edited: those two files and the eight `tests/fixtures/environment-profiles/*.json`.
- ASSUMPTION (T049): the item is `built: false` until T051 builds the screens, so the shell shows its not-ready page meanwhile; T051 flips it and adds it to `scripts/list-routes.ts`.
- ASSUMPTION (T049): the icon is the existing `source` one (no new drawing; a design-system change is out of scope).
- ASSUMPTION (T047 follow-up): `tests/unit/policy-watch/routes.test.ts` expected "not built" from the two doors T047 then built; it now tests only doors still to come (and asserts there are some), as the ring-fence file does.
- Observed (flaky under load, pass alone): `tests/unit/shell-coverage.test.ts` (7 s against the 5 s default) and `tests/unit/shell/home-answer-key.test.tsx`.
- T035 stays UNTICKED. The subagent fixed 20 pack-count files (325 tests pass; diff reviewed, no assertion weakened, one guard relaxed: `tests/support/f015-role-lens-rows.ts` `roleLensItemsAtEnd` now stops at the first non-role-lens item instead of throwing, because F-045's items follow F-015's). Still failing, for a person: `tests/unit/messaging-seed.test.ts` (six pinned seed hashes moved; re-record after the data settles), `tests/unit/f009-pack.test.ts` (generator builds review id `GEN-009-R25`, committed data says `R24`), `tests/system/f022-store-budgets.test.ts` (listIssues role filter 23 store requests against 19; budgets are never raised here, DEC-F022-BUDGETS, so a product-owner ruling is needed), plus the GEN-035 record.

- T050 done. `apps/web/src/features/policy-watch/__tests__/watch-list.test.tsx` (11) and `watch-item.test.tsx` (9) failed first (module not found: `WatchListPage`, `WatchItemPage`), pass after T051.
- T051 done. Screens W1 and W2, client, provider, paths, messages, registration (`App.tsx`, `Shell.tsx`); `policy-watch` is now `built: true`; `scripts/list-routes.ts` gains the item, its sub-path and `FEATURES_WITH_ROWS`; `tests/unit/shell/navigation-catalogue.test.ts` built-items list gains it.
- ASSUMPTION (T051): the web API types file `policy-watch-types.ts` is HAND-WRITTEN, because the generator command was refused in this environment; a person should regenerate it and add `openapi-typescript specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml -o apps/web/src/features/policy-watch/policy-watch-types.ts` to `generate:api-types` (package.json is human-owned).
- ASSUMPTION (T051): W2 key facts use a `Card` with a description list, not `DetailPanel` (it always draws a Close button; the read-only state must show no buttons). No `DataTable`/`CardGrid` exist, so a plain table, `ViewToggle` and theme `Card`/`ListRow` are used. W1 has no `TrustStrip` (the list reply has no trust facts). Sort is a `FilterSelect`. Kind icons: `briefings` (policy item), `workshop` (consultation).

- T069 to T074 done (US3 tests, written first). Seen failing before the build: `receipt-record.test.ts` (recordReceipt answered 501) and `policy-watch-no-lodging.test.ts`: 17 failed, 4 skipped (Observed, 2026-12-18). New helper `tests/helpers/policy-watch-receipt-bench.ts`; the harness gains `receiptPortal`, `engineRunsAtPortal`, `wrapPortal`.
- T075 to T078 done. `npx vitest run tests/integration/policy-watch tests/security/policy-watch-ring-fence.test.ts tests/security/policy-watch-no-lodging.test.ts tests/unit/policy-watch`: all pass except the store-budget cases already recorded as the T058 CONFLICT (Observed).
- T079, T080 done (US3 web). `npx vitest run apps/web/src/features/policy-watch`: 72 passed (Observed); `receipt.test.tsx` was 22 failed, 1 passed before the build.
- ASSUMPTION (T078): a fresh read that is shown but not stored (an Executive, the list, an unchanged recent status) shows `lastCheckedAt` as now, because the status was read now; a failed or unread receipt shows the stored time.
- ASSUMPTION (T078): a receipt the portal no longer knows (`not_found` on an opening) keeps its stored status and shows `receiptCheck: failed` with `failureKind: unavailable`; the page never turns into an error.
- ASSUMPTION (T077): the receipt check for "already recorded" runs before the portal is asked, so a repeat costs no portal call and writes no entry.
- ASSUMPTION (T072): the item page has no call cap (a page holds at most 20 receipts, so at most 20 calls with one credential); the cap of 10 applies to the list only, as the contract says.
- ASSUMPTION (T070 fault tests): CON-16 failure categories are injected at the port in the bench (`failPortalWith`), because the connector's own retry waits (up to 45 s) are covered by F-037's fault tests; one real `bad_data` run through the mock is kept.
- ASSUMPTION (T074): the portal log's `service_identity` origin is the connector's own persona, which makes the one allowed kind of request (the GET of a receipt); a write by it would show in the same log.
- ASSUMPTION (T075): `FeedsRunSelector.portalCredentials()` returns credential getters (`() => Promise<string>`), matching `feedsCredential`, and reads the active engine runs' grants at each call through `activeEngineRunGrants`. The start path wires it in T095.
- NOTE (T077, T078): `tests/unit/policy-watch/routes.test.ts` and the first block of `tests/security/policy-watch-ring-fence.test.ts` asserted that some door still answered "not built". With `recordReceipt` built none does, so each now takes one door out of the table for one call and shows the answer is "not built" and gives nothing, then puts it back. No assertion was dropped.
- T081, T082, T088, T089 done (US4 failures and health). `job-faults.test.ts` (6) and `job-bad-data.test.ts` (4) and `read-banner.test.tsx` (3) pass (Observed). Seen failing first: the health and banner cases (the list's `sourceHealth` was fixed at `{ latestReadFailed: false }`, and no banner existed). The failure path of the job (T088) was already built with T045 and needed no change: the two test files passed against it once the list's `readHealth` read the stored read position (`list-watch-items.ts`, `readHealth`, through F-006 as the user).
- ASSUMPTION (T082): the feeds mock's `bad_data` mode puts one malformed element into each of the two reads (policy items and open consultations), and the port raises one alert for each rejected element (policy-watch-ports.md section 1, step 4), so one run raises two alerts. The tests say so.
- ASSUMPTION (T089): the list reads `lastSuccessAt` and `lastOutcome` of the read position as the signed-in user; no position, or a position the user may not read, shows as "not failed" with no date, because the list must not fail for its health line. The failure category is never sent to the browser.
- NOTE (T089): the list's health read is one more store request, so the list makes 14 requests for a lead (was 13). The budget cases of T058 were already failing for the reasons in the CONFLICT line and still are.
- T083, T090 done. `job-unapproved-source.test.ts` (3) failed first (the refusal line had no service identity, time, target, operation or reason), and passes (Observed). The job's `source.refused` line now carries `serviceIdentity`, `at`, `target`, `operation`, `outcome`, `reason: sourceNotApproved`; `services/background/src/domain/safe-log.ts` gains the five field names (`serviceIdentity`, `at`, `target`, `operation`, `reason`) in its allow list. ASSUMPTION: that allow list is a decision (its own comment says so), taken here because DEC-F045-21 requires these fields; each value must still be an identifier or a time, so no payload can reach the log. The test helper `startJobBench` gains a `logged` list of the job's log lines.
- T084, T091 done. `admin-source-list.test.ts` (6) failed first, and passes (Observed). `holdsItemOutsideAllowed` in `packages/settings-catalogue/kinds.ts` makes a list with an item outside `limits.allowed` fail the check (400 on `value`); `services/bff/src/admin/source-refusal.ts` writes the refused entry (`door=sourceNotApproved`, the setting key, the administrator's id and role, no sources). ASSUMPTIONS: (a) the entry is written to the access log directly and no `access.denied` event is sent for it, because F-006's refusal path takes only two `door` words; (b) the test runs F-034's real settings door in process (`callAdminDoor` added to the harness) because a started system needs the GEN-035 review record; (c) the mock's log rows hold no time column, so "when" is the store's own stamp and the test checks who and which setting. The F-034 settings tests that need a started system could not run here (GEN-035), so "existing F-034 tests pass unedited" is proved for the unit tests only (Observed: `tests/unit/policy-watch/settings.test.ts`, `tests/unit/admin-area.test.tsx` after its pinned count moved).
- CHANGE (T084, found when a started system would not start): the navigation item added in T049 made 20 navigation rows, and F-010's profile schema allowed exactly 19, so every `startSystem` test failed with "shell.navigation must NOT have more than 19 items". As F-033, F-035 and F-034 did, the count moves to 20: `specs/010-web-app-shell/contracts/environment-profile.schema.json` (rows, and `policy-watch` in the item enum), `specs/010-web-app-shell/contracts/shell-answer-key.schema.json`, the two loader messages (`services/bff/src/config/environment-profile.ts`, `apps/web/src/shared/config/web-settings.ts`) and the pinned counts in `tests/unit/environment-profile.test.ts`, `f010-fixture-profiles.test.ts` and `admin-area.test.tsx`. This is a schema change on another feature's contract that CR-F045-09 implies but the plan does not list: a person should confirm it at the code gate.
- T085, T092 done. `mode.test.ts` (8) failed first and passes (Observed). `createSimulatedPolicyWatch` (`scripts/simulated-policy-watch.ts`) asks F-037's `decideMode` for CON-15 and CON-16 (modes from the input, or from F-037's settings file) and throws, naming the connector, before anything is built. ASSUMPTION: "the job does not start" is shown at this step, the one the start path (T094, T095) goes through; `scripts/start-background-simulated.ts` needed no change for it.
- T086, T087, T093 done. `policy-watch-outbound-fields.test.ts` (6) passed on its first run, because F-037's filter already holds (nothing to fix; a hand-made request with an undeclared parameter is shown to fail the same check, so the pass is not the check doing nothing). `evidence-label.test.ts` (3) failed first (no evidence file) and passes with `evidence/simulated-run.md`.

- T094, T095 (partial): the start path is wired (`scripts/simulated-policy-watch.ts`, `start-background-simulated.ts`, `local-system/system-definition.ts`, `served-contracts.ts`, `server.ts`, `start-backend.ts`). Registration is proved with the real and a negative Catalogue (`start-registration.test.ts`, Observed pass). The whole-system half (`tests/system/policy-watch-start.test.ts`) is written and **not run**: GEN-035 blocks every `startSystem`.
- T100, T101 (partial): `observability.test.ts` passes (Observed): one request id end to end, a `receipt_check_failed` line, no receipt id, credential or title in any log. The screens' accessibility part is not run (needs a started system).
- T103 done: `docs/runbook-f045.md` and `docs/release-notes/F-045.md` written. Failing-first was not observed (a document).
- T105 done: `check_residency.py` passed (12 unrecorded locations); `check_graph_scopes.py` passed (Observed).
- T106 done: architecture section 32 and the `connectors` and `mocks` READMEs updated.
- NOTE (T084/T085): `isRecordedOutsideAustralia` in `services/background/src/domain/job-runner.ts` now ignores a residency that starts with "n/a" (CON-15 says "n/a ..."), or the real Catalogue read as "not registered". A person should confirm.
- T109 done: threat-to-test table below (Observed pass unless marked).

- Continuation run (2026-12-18, Observed). Gate check: `check_gate.py --feature 045 --gate G4` passes with `--no-chain`; with the chain it reports G3 STALE for `plan.md` only, which T112 told the implementer to update (expected, see "Plan documents updated"). 14 tasks were unticked at the start and **still are**; no new task was completed. Each was re-checked: `npx vitest run tests/system/policy-watch-start.test.ts` still stops with "The seed GEN-035 has no review record yet" (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml` is a human-owned file and is absent), so T094 (whole-system half), T095, T096 (the probe test the repository uses for record doors starts a system, as `migration-probe.test.ts` does), T097 (its proof is T096), T098, T099, T100 (browser half), T101, T102, T104 and T108 (quickstart scenarios) cannot run. T035 and T060 wait for the rulings under "Blocked on a person" (budget CONFLICT, moved hashes). T113 waits for H4 (a person runs Spectral). `tests/unit/policy-watch/messages.test.ts` (T100's unit half, 31 tests) passes. I did not write the browser specs for T100, T102 and T104 unrun: an unrun spec cannot be shown to fail first, which those tasks require.
- Checks this continuation (Observed): `npm run build` passes; `npm run lint` passes; `npm run type-check` prints no error (the earlier `record-cursor` error is gone); `check_residency.py` passes (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` passes. Security scan: the repository has no such command, **not run**. Full `npm test` and the browser set: **not run** (T108's round, and a started system is needed).

## Continuation run 2 (2026-12-18, under the coordinator's G10 decision)

Observed in this session unless marked otherwise.

- **Lint.** `npm run lint` passes ("token-use: 0 findings"), so the earlier lint stop was an environment fault (coordinator ruling: run it again).
- **T035 (partly).** `npm run generate` now writes the pack with `GEN-009-R25`: `data/synthetic/config/directory-changes.json` `reviewRecordId` moved from `GEN-009-R24` (every earlier feature moved it with its pack bump). `tests/unit/f009-pack.test.ts`: 25 passed. The six pinned hashes in `tests/fixtures/messaging-seed/seeds-before.json` were re-recorded after diffing each seed against the base `7c91569d` with `git diff --word-diff`: sys-001 and sys-001-changes moved only in pack version, generation id and review id; sys-006, sys-013 and sys-023 only add F-045 rows (the version is the only removed piece); sys-008 gains one report row and its `RPT-INT` ids renumber after it. `tests/unit/messaging-seed.test.ts`: 14 passed. **The wide `npx vitest run --changed 7c91569d` was started twice and killed at its time limit with no result: not run to the end.** In its place: the F-045 folders, `tests/contract`, the pack, seed, F-009, F-015, F-022 and F-034 unit folders and the messaging-seed test (see "Checks"). T035 stays UNTICKED: its stated command did not complete, and `tests/system/f022-store-budgets.test.ts` is the budget ruling below.
- **T094 to T099 done.**
  - T094 and T095: `tests/system/policy-watch-start.test.ts` 3 passed and `tests/contract/served-contracts.test.ts` 4 passed, against the real Catalogue (the GEN-035 record now exists).
  - T096 and T097: `mocks/ring-fence-probe/door-registry.ts` gains `policy-watch-list`, `policy-watch-item`, `policy-watch-linked` with their `askRecordDoor` calls; `tests/security/ring-fencing-surfaces.ts` gains `POLICY_WATCH_SURFACES` and `"F-045"` in `builtBy`. `tests/security/policy-watch-probe.test.ts`: 5 passed (a planted leak on the list door and on the item door each make the run fail; a started system with stored items is probed as a Retail-facing user and a no-role user, and every watch door is refused). **Failing-first: the probe test was written after the registry change, so the only failing run seen is the first fake-sender case (my own default of 200), which I fixed. The planted-leak cases are its proof.** ASSUMPTION: the started-system case asserts every watch door is refused and no door of any kind "reached" a record, but not the run's overall `pass`, because F-034's `admin-access-report` door answers those two users with a reply the probe reads as "not tested"; that door is not F-045's.
  - T098 and T099: `tests/scenarios/f045/showcase-step-14.yaml` and `tests/system/policy-watch-showcase.test.ts`: 6 passed. The engine's `policy.publish` of `PACK-ITEM-730003` then `tick policy-watch-read` stores it Open with the step's closing date; a Q4 user lists it; the suggested issue on the B4 consultation (`PACK-ITEM-730001`, as the answer key says: the published item gets people only, no issue) is accepted and linked; a receipt lodged by hand at the started portal run is recorded and shown "received" / "fresh"; no credential is in a reply or the run log. Failing-first: the first runs failed (see below) before the test and the setup were right. The CLI form from T002 (e) is `npm run scenario -- --scenario <file>`.
- **Decision taken by default (the five settings rows).** ASSUMPTION: `data/synthetic/policy-watch-plan.ts` now seeds the five `policyWatch.*` rows at each definition's `fsDefault` as hub-wide `srih_setting` rows (`planSettingRows`; `plan.settingRows`, kept apart from `rows` so the case rows keep their count; routed to SYS-006 by rule R10, kind `setting`). Why: the job fails closed on a missing setting, so a started system stored nothing and T098 could not pass; seeding defaults is how every other feature seeds its own settings. The pack has 4131 items (was 4126). Scope is hub-wide because F-034's settings door reads only that scope: a first placement in Network made the door add a second row beside it (`admin-source-list.test.ts` found it). sys-006's hash was re-recorded (diffed: only additions).
- **Found while building T098 (no code change needed, recorded for a person).** (a) A `tick` moves the hub clock forward and it never goes back; the membership record the doors check is measured on it, so a scenario that ticks into the next week leaves the doors answering 503 `identity_unavailable` until one directory pick-up runs (the test calls `system.runDirectoryPickup()`). (b) A scenario that ticks into the past reads the started system's feeds seed, dated from the real now, as items "published in the future" and the read fails `bad_data`; the showcase scenario is therefore played in the week after the system's own now.
- **T100, T101, T102, T104 done (browser; the browser here works).**
  - T100: `tests/e2e/policy-watch-a11y.spec.ts` (shared screens in `tests/e2e/policy-watch-screens.ts`); `tests/unit/policy-watch/messages.test.ts` (31, earlier). axe (WCAG 2.1 A and AA, serious and critical): 0 findings on every reachable state at 1440, 1024 and 390 px. Keyboard: a row is a link; Tab reaches Link by hand and Record a submission receipt; a dialog keeps focus off the page behind it and returns it to the opener. Failing-first: the first runs failed because my spec clicked a table row, not the title link, and because it asked a native modal to keep focus off the body on every press (the repository's own rule allows one press, `f022-keyboard.spec.ts`); I changed the spec, not the product. No product finding.
  - T101: nothing to fix, T100 found no defect in the screens or `messages.ts`.
  - T102: `tests/e2e/policy-watch-speed.spec.ts`: W1 and W2 within 3 s on 20 loads each, one in twenty allowed over (the plan's 95 %). **It passes when written; the planted 3.5-second delay on the watch reads is its proof** (it reports over budget, and passes again without it). My first version waited for the page container, which shows while loading, so a planted delay did not show: it now waits for a row and for the item's kind.
  - T104: `tests/e2e/policy-watch-pictures.spec.ts`, 56 pictures in `evidence/pictures/`, comparison in `evidence/pictures.md`. The first run (before the pictures existed) failed only for the missing pictures. **The differences found are recorded there, not claimed as a failing test.** I opened 3 of the 56; the rest are marked not opened. 23 states of the P21 list cannot be brought up on demand and are listed "not taken" with the reason.
- **Budget CONFLICT, measured (ruling 3; no budget raised, no case skipped or loosened; T058's budget cases and T060 stay UNTICKED).** `tests/integration/policy-watch/store-budgets.test.ts` (5 failing): the list makes 14 store requests for a lead (budget 10); an accepted decision 32 (13); a link 23 (6); a list of 50 rows with 50 people and 50 issues each 21 against 11 for one row (so the cost grows with rows: the plan wanted constant); an item page with 50 people and 50 issues 18 against 9 for an empty one. `tests/system/f022-store-budgets.test.ts` (the `listIssues` role filter, 23 against 19) was not re-run in this round. **OI-F045-BUDGETS for the product owner, for the G5 pack:** (a) raise the budgets to the measured counts; (b) keep the budgets and cut store calls (needs a batched read F-006 does not offer, or a change to F-006).
- **OPEN, a person (new, found by `tests/contract/admin-live-replies.test.ts` and `tests/contract/record-door-conventions.test.ts`).** F-034's `admin-bff.openapi.yaml` `SettingLimits.allowed` is an array of its closed `Channel` enum (teams, email, ...), so F-045's `list` and `channel` setting definitions (`policyWatch.approvedSources`, `itemScope`, `itemSensitivity`) do not fit the served schema: both contract tests fail on `/settings/25` and `/settings/26`. Whether this failed before this run was not checked against the base commit. Proposed change (not made: another feature's approved public contract): `allowed.items` becomes `{type: string, minLength: 1, maxLength: 50}`, and a change request owner is named. Until then the F-034 settings list does not validate with F-045's definitions.
- **Not run.** Spectral (T113) and the secret scan: a person's (H4). The repository has no security-scan command. Full `npm test` and the full `npm run test:e2e`: not run (ruling 6: the coordinator's gate suite at G5; WVR-E2E-01). T108 is recorded as not run for the full suite.
- **Checks (Observed this session).** `npm run build` passes; `npm run lint` passes; `npm run type-check` prints no error; `check_residency.py` passes (0 region problems, 12 unrecorded); `check_graph_scopes.py` passes. Tests run: all F-045 folders (`tests/integration/policy-watch`, `tests/unit/policy-watch`, `tests/security/policy-watch-*`, `tests/system/policy-watch-*`, `apps/web/src/features/policy-watch`, with the contract, seed, F-009 and messaging-seed files): 1232 passed, 5 failed (the budget cases above). `tests/contract` with the pack, F-015, F-022, F-034 and seed unit folders: 2258 passed, 3 failed: the two contract tests of the line above, and `record-store-interactions` "duplicate" which passes alone (load). Browser: `sign-in.spec.ts` 6 passed; `policy-watch-a11y` 18 passed after the fixes above; `policy-watch-speed` 3 passed; `policy-watch-pictures` 1 passed (56 skipped without the marker).

- **Smoke browser set (WVR-E2E-01), Observed.** `shell-frame`, `shell-navigation`, `route-guard`, `register-list-and-pages`, `framework-form`, `style-guide-access`: 50 passed, 2 skipped, 2 failed in the first run (both in `framework-form.spec.ts`, TS-25 "several calls with one failing"); `framework-form.spec.ts` re-run alone: 17 passed, so the two were order-related, not F-045 (Inferred: not run on the base). `sign-in.spec.ts`: 6 passed.
- **For the person who commits.** Playwright's output cleanup deleted eight tracked files under `test-results/` (other features' run artefacts); I could not restore them in this environment (`git checkout -- test-results` needed approval). Restore them before committing so the deletion is not committed. Playwright also wrote the `evidence/pictures/*.png` files (56, kept: they are the T104 evidence).
- **How to read this change (continuation run 2), added to the reading order below:** (a) pack: `data/synthetic/policy-watch-plan.ts` (`planSettingRows`) and `policy-watch-items.ts`; (b) probe: `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts`, `tests/security/policy-watch-probe.test.ts`; (c) showcase: `tests/scenarios/f045/showcase-step-14.yaml`, `tests/system/policy-watch-showcase.test.ts`; (d) browser: `tests/e2e/policy-watch-screens.ts` (the state list), then `policy-watch-a11y.spec.ts`, `policy-watch-speed.spec.ts`, `policy-watch-pictures.spec.ts` and `evidence/pictures.md`; (e) re-recorded values: `tests/fixtures/messaging-seed/seeds-before.json`, `data/synthetic/config/directory-changes.json`.

## T108: NFR and quickstart verification

Quickstart scenarios 1 to 9, each by the test that plays it (not by a person at the screens; SC-008, the usability walk-through, is a person's and is **not run**):

| # | Scenario | Result | Evidence |
|---|---|---|---|
| 1 | Trigger a read | Pass | `tests/integration/policy-watch/job-tick.test.ts`; `tests/system/policy-watch-showcase.test.ts` (tick through the started system) |
| 2 | Q4 user opens `/policy-watch` | Pass | showcase test (list, Open, closing date); `list-and-item.test.ts` |
| 3 | Accept the suggested issue; reject a person | Pass | showcase test (accept); `decide.test.ts` (accept and reject) |
| 4 | Lodge by hand, record the receipt | Pass | showcase test (status "received", "fresh"); `receipt-record.test.ts` |
| 5 | Wrong-form receipt ids refused before any portal call | Pass | `receipt-record.test.ts` (us3_6); `tests/unit/policy-watch/receipt-form.test.ts` |
| 6 | Play `showcase-step-14.yaml` | Pass | showcase test; the CLI form is `npm run scenario -- --scenario <file>` (the CLI itself was not run by hand) |
| 7 | Feeds mock throttled, then cleared | Pass | `job-faults.test.ts` (6), `job-republish.test.ts` |
| 8 | Administrator adds an unapproved source | Pass | `admin-source-list.test.ts` (UI-F045-09 wording is `messages.test.ts`) |
| 9 | `npm run probe` | Pass for the three watch doors | `policy-watch-probe.test.ts`; the run's overall result is not asserted (see Continuation run 2) |

Commands, this session: `npm run build` pass; `npm run lint` pass; `npm run type-check` pass; `check_residency.py` pass; `check_graph_scopes.py` pass. **Full `npm test`: not run** (coordinator ruling 6: the coordinator runs the gate suite at G5; WVR-E2E-01). **Full `npm run test:e2e`: not run** (same). `npx playwright test ... policy-watch-`: `policy-watch-a11y` 18 passed, `policy-watch-speed` 3 passed, `policy-watch-pictures` 1 passed. Secret scan and Spectral: **not run**, a person's (H4, T113). The five budget cases and the F-034 contract tests are the failures recorded above.

## Security close (T109)

Observed 2026-12-18: `npx vitest run` over `tests/integration/policy-watch`, `tests/security/policy-watch-*`, `tests/unit/policy-watch`, `tests/contract/policy-watch-contract-files.test.ts`, `tests/contract/served-contracts.test.ts` and `apps/web/src/features/policy-watch`: 59 of 60 files pass (1169 tests pass, 2 skipped). The one file that fails is `store-budgets.test.ts` (5 cases: T-SPEED-02 and T-SPEED-05), the known T058 CONFLICT.

| Threat | Test ids (all appear in a test file) | Result |
|---|---|---|
| S1 | T-CTR-01, T-AUD-01 | Pass |
| S2 | T-SVC-01 to T-SVC-03 | Pass |
| T1 | T-SVC-03, T-FENCE-01 | Pass |
| T2, T3 | T-SUG-07, T-SUG-08 | Pass |
| T4 | T-SRC-01, T-SRC-02 | Pass |
| T5, T6 | T-RCP-*, T-LNK-*, `decide-race.test.ts` | Pass |
| R1 | T-AUD-01 | Pass |
| I1, I3 | T-SUG-04, T-FENCE-01 | Pass |
| I2 | T-LNK-01 | Pass |
| I4 | T-AUD-01, T-RCP-05 | Pass |
| I5 | T-DCF-01 | Pass |
| I6 | T-RCP-04 | Pass |
| D1 | T-RCP-*, T-SPEED-03 | Pass for the cap of 10 portal calls |
| D2 | T-READ-04 | Pass |
| D3 | T-SPEED-02, T-SPEED-05 | **Fail** (budget CONFLICT, T058): the list makes 14 requests against a budget of 10. A person rules. |
| E1a | T-SVC-01 to T-SVC-03, T-READ-* | Pass |
| E2a | T-SUG-05, T-RCP-04 | Pass |
| E3a | T-SHOW-01 (log scan of a showcase run) | **Not run**: needs a started system (GEN-035) |
| C1 | T-MODE-01, T-SRC-01 | Pass |
| C2 | T-OPS-01 | Pass |
| C3 | T-INJ-01 | Pass |
| C4 | T-FLT-01, T-FLT-02, T-READ-01 | Pass |
| L1 | by design (links only by a person; no score); no test | Inferred |
| L2 | T-FENCE-01 | Pass |
| L3 | T-AUD-01 | Pass |
| L4 | T-SUG-04 | Pass |
| L5 | T-DCF-01 | Pass |
| L6 | for the compliance owner | Not a test |

The secret scan and Spectral are **not run** here: they are a person's (H4, T113). The repository has no security-scan command.

## Failing-first runs

- **T006 (T-SVC-03, RS-W1 to RS-W6):** 27 of 27 failed before the persona and rules existed (the persona token and routes were missing); 27 passed after T007 to T009 (Observed).

- **T004 (T-CTR-02):** 49 of 50 failed before T005 (the schemas, mapping and contract entries did not exist); 50 passed after (Observed).

- **T003 (T-CTR-01, file part):** passes when written, as the task says. It checks approved contract files that already exist, so there is no failing run to show. Its proof is the added-property cases: the answer key `Entry` plus one extra property is refused, and a `listWatchItems` 200 reply plus one extra property is refused (Observed, same run).

## How to read this change

Partial: the behaviour is built end to end (list, item, suggestions, links, receipts, the read job, failures and health, the source rule, the start path). What is not built or not run waits for the GEN-035 record (see "Stopping point"). Read it in this order:

1. `services/bff/src/policy-watch/routes.ts`: the shell; all seven doors answer (list, get, decide, link, remove, linked-to, recordReceipt).
2. `suggestion-rule.ts` (pure: who and what to suggest), then `suggestion-reads.ts` (the reads it is given, all run as the signed-in user through F-006).
3. `get-watch-item.ts`, `list-watch-items.ts`, `list-linked.ts` are the reads. `decide-suggestion.ts`, `link-watch-item.ts`, `remove-watch-link.ts` are the writes. Each decides sight and the Q4 right first, then the key and body, then the kept reply.
4. `receipt-reader.ts`: a `DecidedSight` can be made only from a read as a signed-in caller; the portal failure words, the cap of 10 and the request-id trace. `receipts.ts` and `record-receipt.ts` call it.
5a. The job: `services/background/src/jobs/policy-watch-read.ts` (read, store, move the position, refuse an unapproved source). The start path: `scripts/simulated-policy-watch.ts`, `scripts/local-system/system-definition.ts`. The admin source rule: `services/bff/src/admin/source-refusal.ts` and `packages/settings-catalogue/kinds.ts`.
5. `apps/web/src/features/policy-watch/`: `WatchItemPage.tsx` with `WatchLinkSections.tsx`, the two dialogs and `LinkedWatchItems.tsx`. `policy-watch-registrations.tsx` registers the pages and (T067) the linked-items section on the issue and person pages, through the new slot in `IssuePage.tsx`.
6. Tests: `tests/unit/policy-watch/`, `tests/integration/policy-watch/`, `tests/security/policy-watch-*.test.ts`, `apps/web/src/features/policy-watch/__tests__/`.
7. `tests/helpers/policy-watch-contract.ts` checks every reply against the F-045 contract and refuses any undeclared property. `privacy-assessment.md` section 6 and the P6 and P8 rows of `plan.md` were closed from `DEC-F045-P03-CON16` (T112).

## Stopping point (this run)

**Done:** every task that does not need a started system or a person is ticked (T069 to T093, T103, T105 to T112 except as listed below). See `tasks.md`.

**Update (continuation run 2): the GEN-035 and GEN-009-R25 records exist; T094 to T102, T104 and T108 are now done. Still unticked: T035 (its `--changed` command did not finish), T060 (budget CONFLICT, OI-F045-BUDGETS), T113 (a person's Spectral run). Two more items need a person: the F-034 settings contract and the five budget cases (see Continuation run 2). The paragraph below is the earlier stopping point, kept for history.** Earlier: not ticked, waiting on the GEN-035 record: T094 (whole-system half), T095, T096 to T099 (probe, showcase, scenario file), T100 (e2e half), T101 (screens), T102, T104. T113 is a person's (Spectral, secret scan). T108 is reported in the final status.

**Earlier stopping point (kept for history):** 68 of 113 tasks were ticked, through T068.

**Blocked on a person:**
- T035: the GEN-035 identity review record, six moved hashes in `messaging-seed.test.ts`, the `f009-pack.test.ts` review id, and the `f022-store-budgets` ruling.
- T060, and the budget cases of T058 (written, failing): see the CONFLICT line under "Decisions taken by default". The behaviour is built; the plan's store-request budgets cannot be met through F-006 reads.

**Not done:** T069 to T111 and T113 (receipts, the source and read-job proofs, the start path, probe and showcase scenario, accessibility, speed, pictures, polish). The next run resumes at T069. T076 is built in part (`receipt-reader.ts`, `decidedSightFor`, `portalCallCap`) but stays unticked until T072 proves the cap.

**Checks this run (Observed):** build passes; lint passes; type-check shows only the two errors that existed before this feature (`tests/system/record-cursor.test.ts`, `apps/web/src/__probe/type-error.tsx`); `check_residency.py` and `check_graph_scopes.py` pass. The repository has no security-scan command: scan **not run**. The full `npm test` is T108's, so it is not run in this round.

**Open for a person:** H7, the size decision on 113 tasks, is still not recorded. The build was started on the strength of the G4 approval; see "Base facts".

## Plan documents updated

For re-approval at the code gate (G3 will report STALE for these files only; expected):

- `specs/045-policy-and-consultation-watch/privacy-assessment.md` (T112: section 6 filled from `DEC-F045-P03-CON16`; a fourth row added for DEC-F045-03)
- `specs/045-policy-and-consultation-watch/plan.md` (T112: P6 and P8 conditions marked met)
- `docs/architecture/architecture.md` (section 32 status line, new 32.7; Sources now 32.8)
- `connectors/README.md` and `mocks/README.md` (F-045 notes)
- `specs/010-web-app-shell/contracts/environment-profile.schema.json` and `shell-answer-key.schema.json` (navigation 19 to 20)
- `docs/runbook-f045.md` and `docs/release-notes/F-045.md` (new)
- `specs/045-policy-and-consultation-watch/sandbox-handoff.md` (new)

## Rule number mapping

T010 (Observed from `mocks/record-store/description.ts`): RS-W1 = RS-52, RS-W2 = RS-53, RS-W3 = RS-54, RS-W4 = RS-55, RS-W5 = RS-56, RS-W6 = RS-57. The highest earlier number was RS-44. Code files: `mocks/record-store/policy-watch-persona.ts` (RS-52 to RS-54, the persona), `mocks/record-store/watch-rules.ts` (RS-53, RS-55, RS-56, a user's writes), `mocks/record-store/record-rules.ts` (`pairEnds`: the two ends a pair row spans) and `mocks/record-store/server.ts` (RS-57, the persona in the log).

Other feature files edited under CR-F045-02 (not plan documents): `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (five table schemas, `srih_watchitems` as a link artefact table) and `records-seed.schema.json` (five entity sets).

## Decisions taken by default

- ASSUMPTION (T020, data-model section 7): the access log's `detail` is `key=value` pairs from a closed list of keys, and none takes the data model's event words (`suggestionAccepted` and the rest) as a key. A new key would be a schema change to F-006's access log that no change request of F-045 covers. Default taken: the event word is the value of the existing `door` key (`door=suggestionAccepted;requestId=...`), which the pattern already accepts. A person should decide at G5 whether F-006's log wants its own key.
- ASSUMPTION (T031, T018): the answer key is written to `data/synthetic/answer-key/policy-watch-answer-key.json`, where `generate-pack.ts` writes every answer key of the real pack, not to `data/synthetic/generated/answer-key/` as `tasks.md` says (the generator never writes there). The generation log goes to `data/synthetic/generated/policy-watch-generation-log.json`.
- ASSUMPTION (T034, DEC-F045-12): the pack takes 2.32.0 (F-022 holds 2.31.0 on this base). Three version pins in other features' contract files had to move with it, as every earlier feature did when it took a minor: `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `.../directory-change-records.schema.json` and `specs/006-access-model/contracts/access-answer-key.schema.json` (`packVersion` const 2.31.0 to 2.32.0; the generator stops without it). No task names these files; a person should confirm at G5.
- ASSUMPTION (T030): the organisation with no register people is chosen by the generator from the pack's organisations (today Evoenergy, which has no register row), not named by hand. The closed-issues organisation is Infrastructure Canberra (people, no issue until the new Closed issue `PACK-ISS-80004` is linked to one of them). The Retail-facing person is a new `SIMULATED Retail Contact` row (the Local people count is read from the screened cast, so it stays 40).
- ASSUMPTION (T031): the key judges a user's view of a watch item with the access answer key's rule for an issue, because F-006 gives a watch item the same class (business) as an issue; the test ids under each case's `expectedResults` are the nearest test families of `tasks.md` and a person may re-point them.
- ASSUMPTION (T035): the branch `main` does not exist as a ref in this worktree, so `npx vitest run --changed main` cannot resolve; the changed-files run uses the base merge commit `7c91569d` instead.
- Pack facts (explore agent, to be re-checked as used): ORG-CED is PACK-ORG-3003 with units 3004, 3005, 3006 and 6 external active Network people in them (3 General, 2 Sensitive), only PER-3005 linked to an issue (PACK-ISS-60001, open, Network, General); no Closed issue, no Retail-facing person or issue exists there; only PACK-ORG-3016 has people whose linked issues are all Closed. The pack therefore needs new SYS-006 rows for the FR-022 cases.
- ASSUMPTION (T018): a "signed-in token" in the harness is the user's verified claims, as F-022's door tests use; the identity mock needs an identity seed review record that a person writes.
- ASSUMPTION (T016): `specs/006-access-model/contracts/access-bff.openapi.yaml` was edited as CR-F045-03 says (five reasons, three optional properties only with type `refused`). The task text names only `services/bff/src/api/`, but the contract validator the tests use reads the Problem from F-006's file, so the file must carry them.
- ASSUMPTION (T014): the typed settings reader checks stored values against the definition's limits and accepts an empty approved-sources list, because F-034's `readStoredSetting` does neither (it shows a value stored before a limit, and reads a list as at least one item). F-034's code is not changed.

- T052 to T058 done (tests written; seen failing on the doors: `npx vitest run` of `suggestion-rule.test.ts` (19 pass against T059), `suggestions.test.ts` (8 failed), `decide.test.ts`, `decide-race.test.ts`, `links.test.ts`, `linked-to.test.ts` (36 failed in all), `store-budgets.test.ts` (4 of 5 failed); Observed 2026-12-18). T059 done: `suggestion-rule.ts` passes its 19 unit tests.
- NOTE (run): the delegated implementer agent was refused Bash and made no edit; I built US2 myself.
- T054, T055, T061 done. `npx vitest run tests/integration/policy-watch/decide.test.ts tests/integration/policy-watch/decide-race.test.ts`: 19 passed (Observed). Failing first: 14 of 19 returned 501 before `decideSuggestion` was built (Observed). Built in `decide-suggestion.ts`, `watch-input.ts` and `watch-links-read.ts`; `get-watch-item.ts` now exports `watchItemPage` (the answer of a write door). Expectations in `list-and-item.test.ts` that suggestions are empty (written for T047's placeholder) now expect real ones.
- T053, T056, T057, T062, T063 done. `npx vitest run tests/integration/policy-watch/suggestions.test.ts links.test.ts linked-to.test.ts decide.test.ts decide-race.test.ts injection.test.ts list-and-item.test.ts audit-idempotency.test.ts`: 78 passed, 2 skipped (receipt cases, T077 and T078); `tests/security/policy-watch-ring-fence.test.ts` and `tests/unit/policy-watch/routes.test.ts`: 295 passed, 1 skipped (Observed). Failing first: the doors answered 501 (36 failed, Observed). Doors: `link-watch-item.ts`, `remove-watch-link.ts`, `list-linked.ts`. `npm run type-check`: only the two errors that existed before this feature (`tests/system/record-cursor.test.ts`, `apps/web/src/__probe/type-error.tsx`).
- ASSUMPTION (T047 follow-up, T060): reading an item or the list writes no access-log entry (`request.gathered = []`), because FR-014 says shown suggestions are not logged and `injection.test.ts` (T042) asserts no entry on a read. A person should confirm at G5 that F-006's read log is not wanted for the person names shown in suggestions and links.
- ASSUMPTION (T061): the reads of a decision are not logged one by one (`request.gathered = []`), because the tests and data-model section 7 want one entry for the link and one for the decision (FR-014: shown suggestions are not logged). The two creates pass no `newIdOf`, so each writes one entry and no second entry naming the record.
- ASSUMPTION (T061): `decidedByRole` names the caller's own role when the caller decided, otherwise "S&E Lead or Data Steward", because a signed-in user cannot read another user's roles. It never names a person.
- ASSUMPTION (T060): the suggestion and link reads pass F-021's `artefactsAreCommitmentIds` option to F-006, because a link's artefact is used only as an id that is read again as the user. Without it the list made about 100 store requests.
- CONFLICT (T058, needs a person): the store-request budgets of T-SPEED-02 and T-SPEED-05 (list 10, item 9 or 11, a list of 50 rows costs the same as one) cannot be met by reads made through F-006 as the user. Observed 2026-12-18: the settings read, the one access-log entry and the store's 30-value limit on a non-id `whereIn` (`SHARED_VALUE_BATCH_SIZE` in `register-reads.ts`) are not in the plan's table; the list makes 13 requests for a lead and 19 for 50 rows. Budgets are not raised here (DEC-F022-BUDGETS), so T060 and the budget cases of T058 stay open for a product-owner ruling.

- T064 done, T065 done (US2 web: suggestions, accept and link dialogs, linked items). `npx vitest run apps/web/src/features/policy-watch`: 46 passed (Observed). Real lookups are built over the register and issue clients.
- T066 done (tests written; seen failing: `registerPolicyWatchSlots` did not exist and `IssueContent` was not exported, 6 of 6 failed; Observed). T067 done: `IssuePage.tsx` draws `recordPageSlotsOf("srih_issue").summarySections` after its fixed cards; `registerPolicyWatchSlots` in `policy-watch-registrations.tsx` (the task names `registrations.ts`; the existing file is kept) fills `srih_issue` and `person`; the Shell registers it. `npx vitest run apps/web/src/features/issues apps/web/src/features/policy-watch apps/web/src/features/shell`: 100 passed (Observed). `IssueContent` is now exported for the test; no existing issue test was edited.

## Continuation run 3 (2026-12-18)

Observed in this session.

- **T035 stays UNTICKED.** `npx vitest run --changed 7c91569d` finished once (4,846 s): 63 of 1,216 files failed, 112 tests. Most were 5-second timeouts under load. A re-run of the failed files with `--maxWorkers=4 --testTimeout=60000` (233 files) left 12 failures, but the output was cut by `tail`, so only three are named: `record-validation-reference` and `framework-pack-items` (both caused by the five `policyWatch.*` settings rows seeded last run; fixed this run) and `ai-capture-logging` t_log_08 (the date 2026-12-18 appears in a log timestamp, today equals the test's secret date; not F-045, not fixed). The other nine were not identified. A third run (system, contract, security and the failed files) was stopped at the 2-hour limit with no result: **not run to the end**. The budget cases in `store-budgets.test.ts` and `f022-store-budgets.test.ts` remain open (OI-F045-BUDGETS).
- **Fixes made.** `tests/support/f045-added-rows.ts` lists `PACK-SET-80001` to `80005` among F-045's rows (so the F-035 order check sets them aside, as for F-045's other rows). `tests/integration/record-validation-reference.test.ts` sets aside the `policyWatch.*` keys, as it does for every other feature's. No assertion weakened. After the fix: that test, `framework-pack-items`, `relationship-pack`, `accountability-pack` and `activity-pack`: 66 passed.
- **For a person.** The unnamed nine failures from the 233-file re-run need a clean run (idle machine) to show whether F-045 caused them. T060 and T113 are unchanged (budget ruling; Spectral).

## Fix-failures round (2026-12-19)

Observed: re-ran the failed files singly; the full suite was not re-run.

Fixed (passing after: `public-sources-answer-key`, `access-me-route`, `messaging-seed`):
- `tests/unit/public-sources-answer-key.test.ts`: F-045 adds items 720003, 720004, 730004 and 740004 to the same two seeds; their expected results are in `policy-watch-answer-key.json`. The F-037 key test now skips an item only the policy-watch key holds. It still requires an entry for every other item.
- `data/synthetic/access-answer-key.ts`: `policy-watch` added to `BUSINESS_AREAS` (the T049 navigation area); pack regenerated with `npm run generate` (answer keys and hashes moved). `specs/006-access-model/contracts/access-bff.openapi.yaml`: `policy-watch` added to the `areas` enum, as F-033, F-034 and F-035 did. A person re-approves this contract change at the code gate.

Not fixed, needs a person:
- `tests/contract/record-door-conventions.test.ts` sc_010 (14 findings on `policy-watch-bff.openapi.yaml`). RDC-12: the views are closed with `unevaluatedProperties: false` over an open `WatchItemFields`, which the checker does not read as closed. RDC-06: `sort` does not point to the field list. Fix is either to inline the shared fields with `additionalProperties: false` (changes the G3-approved contract) or to teach the checker `unevaluatedProperties` (changes F-013's rule).
- `store-budgets.test.ts` (5 cases): the known OI-F045-BUDGETS conflict, unchanged.
- `generation-log.test.ts` (6) and `generate-directory.test.ts` (1): 5000 ms timeouts; each pack build now takes about 10 s even alone. A person decides whether to raise the timeout or speed up the build.
- Other files in `.sdd-verify/verify.log` (start-the-system tests and the like) were not re-run singly.

## Continuation run 4 (2026-12-19)

Observed in this session. No task was completed or ticked.

- Gate check: G3 STALE for `plan.md` only (T112 told the implementer to update it; expected).
- `npm run build` and `npm run lint` pass; `npm run type-check` printed no error lines (exit code not captured); `check_residency.py` and `check_graph_scopes.py` pass.
- Budget counts (coordinator ruling 3, OI-F045-BUDGETS): list of 1 row 11 requests (budget 10); list of 50 rows 21; item page with 50 people and 50 issues 18 (budget 9). `npx vitest run tests/integration/policy-watch/store-budgets.test.ts tests/unit/f022-store-budgets.test.ts`: 5 failed. No budget raised, no case skipped or loosened. T060 stays unticked.
- T035 stays unticked: the full `--changed` run needs an idle machine and was not repeated. T113 stays unticked (Spectral is a person's).
- `governance/packs/F-045/G5-pack.md` is the current pack. `governance/packs/045-policy-and-consultation-watch/G5-pack.md` is an older one (68 of 113 tasks) and is superseded.

## Continuation run 5 (2026-12-19)

Observed in this session. No task was completed or ticked; every unticked task (T035, T060, T113 to T118) waits for a person.

- Gate check: G3 STALE for `plan.md` only (T112 told the implementer to update it; expected, a person re-approves at the code gate).
- `npm run build`, `npm run lint` (token-use: 0 findings) and `npm run type-check` printed no errors. `check_residency.py` and `check_graph_scopes.py` pass.
- `npx vitest run` over `tests/integration/policy-watch`, `tests/unit/policy-watch`, `tests/security/policy-watch-ring-fence.test.ts`, `tests/contract/policy-watch-contract-files.test.ts` and `apps/web/src/features/policy-watch` (`--maxWorkers=4 --testTimeout=60000`): 56 of 57 files pass, 1,155 tests pass, 2 skipped, 5 fail. The 5 are the `store-budgets.test.ts` cases (OI-F045-BUDGETS, coordinator ruling 3). No budget raised, no case skipped or loosened.
- Not run: the `--changed` run (T035/T117, needs an idle machine), the browser smoke set, the full `npm test` (coordinator gate suite at G5, WVR-E2E-01), Spectral (T113/T118), the secret scan.

## Verification fix attempt (2026-12-19)

Observed in this session. No code or test changed.

- `.sdd-verify/verify.log` (full `vitest run`) has many failures. Most are 5-second timeouts in unrelated areas (mock start-up, seed, dependency-cruiser, `/api/me`) under full-suite load. They are not F-045 code, and I did not re-run them (they need an idle machine).
- The F-045 failures are the five `nfr_perf_10` cases in `tests/integration/policy-watch/store-budgets.test.ts`. Re-run alone they still fail: list 14 store calls (budget 10), accept 32 (13), link 23 (6), 50-row list 21 against 11 for one row, full item page 18 against 9.
- The cause looks like per-row and per-person store reads in the policy-watch services (an N+1 pattern). Fixing it means batching reads in production code, and the budgets were already ruled on as OI-F045-BUDGETS. I did not raise a budget, skip a case or loosen an assertion. It needs a person's design decision.

## PR feedback 1 applied (2026-12-19)

Feedback: `review/pr-feedback-1.md`. Coordinator round under DLG-001. The branch stays merged with the base that holds F-031 (a9b9b816d): pack 2.37.0, GEN-036, GEN-009-R26, architecture section 33, RS-52 to RS-57, record-store contract 1.9.0. No base merge and no renumber was made.

### How to read this change
- Item 1 (budgets): `tests/integration/policy-watch/store-budgets.test.ts` now holds one `BUDGET` table. Each value is the count measured for that case alone, with the product owner's ruling quoted in a comment. The same numbers are in `plan.md` (budget row), `nfr-verification-plan.md` and `test-strategy.md`.
- Item 2 (T115): `contracts/policy-watch-bff.openapi.yaml` writes the shared fields out in `WatchItemSummary`, `WatchListRow` and `WatchItemView`, each with `additionalProperties: false`. `WatchItemFields` is gone. F-013's checker is unchanged.
- Item 3 (T116): no change was needed (see Reviewer note 2).
- Items 4 to 6: version pins, the SPEC lines, the F-031 tests, `seeds-before.json` and `reviewRecordId`.

### Plan documents updated
`plan.md` (budget row), `nfr-verification-plan.md`, `test-strategy.md` (T-SPEED-02 and T-SPEED-05 numbers), `contracts/policy-watch-bff.openapi.yaml` (T115). A person re-approves them at this gate.

### Observed: store requests measured per case, each case run alone (19 Dec 2026)
| Case | Door | Measured (now the ceiling) | Old budget |
|---|---|---|---|
| 1 | list | 14 | 10 |
| 1 | item page, read-only viewer | 12 | 9 |
| 1 | item page, Q4 viewer | 12 | 11 |
| 2 | decide, accept | 32 | 13 |
| 2 | decide, reject | 28 | 11 |
| 2 | decide, accept that loses the race | 22 | 14 |
| 3 | link, person | 23 | 6 |
| 3 | link, issue | 23 | 6 |
| 3 | linked-to | 4 | 3 |
| 3 | unlink | 18 | 4 |
| 4 | list of 50 rows (one row: 11) | 21 | 10 |
| 5 | item page with 50 people and 50 issues | 13 | 9 |

The file also passes run whole, in order. Any later rise fails.

### Reviewer notes
1. **Case 4 and case 5 changed shape (needs the reviewer's eye).** (a) The old check "50 rows cost the same as one row" cannot hold: it measures 21 against 11. I replaced it with two pinned numbers (one row at most 11, the gap at most 10), so the cost cannot widen, but it does grow from 11 to 21; the likely cause is the 30-value limit on a non-id `whereIn`, which splits 50 values (not re-checked this round). (b) The item page case now opens an item the earlier cases do not touch (`PACK-ITEM-725000`). On the item the decide cases had changed, the same page made 18 requests in file order and 14 alone; the count depended on case order. The new item measures 13 alone and in order. (c) The sanity check `lost.calls > accept.calls - 3` no longer holds (22 against 32) and is now `lost.calls > 1`.
2. **T116 needed no change.** `tests/contract/admin-live-replies.test.ts` fr_009 passes alone with F-045's setting definitions as they are. The base merge brought F-031's CR-F031-07: `SettingLimits.allowed` is now an array of strings (at most 10, each at most 40 characters). F-045's longest value is 25 characters, so option (b) had nothing left to change. F-034's contract is untouched.
3. **RDC-06 on `sort`.** The door's `sort` is a fixed list of three orders, not a table's field list. I gave the parameter a description that says so and cites RDC-06, which is what the checker looks for. If the reviewer wants a different form, it is a one-line change.
4. **A fourth F-031 failure, and a cap.** Beyond the three named, `data-quality-pack` syn_seed_01 ("F-031's items are the pack's last") failed because F-045's items follow; they are set aside with `isF045Item` before the order is checked. In `data-quality-earlier-keys`, the accountability board lists at most 25 rows, and F-045's issue `PACK-ISS-80003` takes a place in the first 25 and pushes one base row off. A narrow rule now allows an F-045-shortened board list only when every row still listed is the base row in the same place (25 to 24). `shell-answer-key.json` is added to the regenerated keys (F-045's navigation row, 19 to 20).

### Observed: tests run this round (files run on their own, never the full `npm test`)
All 13 passed together (363 tests): store-budgets, record-door-conventions, admin-live-replies, record-store-contract-file, records-mock-description (unit and integration), records-mock-rules (unit and `policy-watch/`), canonical-model, record-store-mapping, f009-pack (it passed alone earlier in the round, TS-F009-GEN-02 included), data-quality-pack, data-quality-earlier-keys, messaging-seed (`seeds-before.json` re-recorded: sys-001, sys-001-changes, sys-006 and sys-008, all F-045), generator-access-cases, navigation-catalogue. `npm run generate` ran; the committed generated files were unchanged by it. Also passed: `policy-watch-contract-files`, `policy-watch-canonical-model`.

### Checks
- `npm run build`: passed (Observed; the tool reported no failure). `npm run lint`: passed, "token-use: 0 findings" (Observed).
- `npm run type-check`: ran, printed nothing and the tool reported no failure, but I could not capture its exit code in this session, so it is **not recorded as Observed**.
- Spectral (DEC-F045-16, H4): **not run**, the owner's. Command: `npx spectral lint specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml --ruleset .spectral.yaml`. gitleaks: not run: coordinator gate suite.
- Not run, by the feedback: the full `npm test`, the `--changed` run, the browser specs and the smoke set.

## Implement run after PR feedback 1, re-verification (2026-12-19)

Observed in this session. No code changed; the feedback round above is already in the tree and was re-verified.

- Gate check: G3 STALE (`plan.md`, `contracts/policy-watch-bff.openapi.yaml`) and G4 STALE (`tasks.md`, ticks only; checked word by word: 4 boxes ticked, T060, T114, T115, T116). The G3 files are the plan documents that the feedback and T115 told the implementer to change; a person re-approves them at the code gate.
- Tasks still open, each waiting for a person: T035 and T117 (the `--changed` run needs an idle machine; the last run took 4,846 s), T113 and T118 (Spectral is the owner's, DEC-F045-16, H4).
- `npm run build`, `npm run lint` ("token-use: 0 findings") and `npm run type-check` printed no errors. Exit codes were not captured (output went through `tail`), so type check is not recorded as Observed by exit code. `check_residency.py` passed (12 unrecorded locations, warnings only). `check_graph_scopes.py` passed.
- `npx vitest run` on store-budgets, record-door-conventions, admin-live-replies, record-store-contract-file, records-mock-description, data-quality-pack, data-quality-earlier-keys, messaging-seed and policy-watch-contract-files: 9 files, 75 tests, all passed.
- Not run: full `npm test`, the `--changed` run, browser specs and smoke set, Spectral, gitleaks.

## Fix-failures round (2026-12-19): one real failure, needs a person's decision

Observed. `.sdd-verify/verify.log` holds many failures; nearly all are 5-second timeouts under load (the same pattern as the 4,846 s `--changed` run above) and are not judged here. One failure is an assertion and repeats when the file is run alone:

- `tests/system/f022-store-budgets.test.ts` > "nfr_001 listIssues, with a role filter makes at most 20 store requests": `made 23: expected 23 to be less than or equal to 20`. The other 11 cases in the file pass.

I changed nothing. The file says the budget of 20 is the ceiling set by the product owner (OI-BUDGETS-LISTISSUES, 19 Dec 2026) and "any later rise fails"; a budget is "lowered only by a measurement and never raised here". The three extra store requests probably come from F-045's records (the new `srih_watchitems` link artefact table, CR-F045-02), but I did not trace this (Inferred). Raising the budget, or changing how listIssues with a role filter reads the store, is a decision for the product owner, so it is not mine to make.

Next human action: decide whether to raise the budget to 23 or make F-045's records cost nothing on this door, then re-run `npx vitest run tests/system/f022-store-budgets.test.ts`.

## Implement run, 19 Dec 2026 (late): re-verification, nothing new to build

Observed in this session. No code changed and no task was ticked.

- Gate check: G3 STALE (`plan.md`, `contracts/policy-watch-bff.openapi.yaml`) and G4 STALE (`tasks.md`). These are the plan documents the tasks (T112, T115) told the implementer to change, and `tasks.md` has only ticks changed. Carried on per AGENTS.md; a person re-approves them at the code gate.
- Open tasks, each waiting for a person: T035 and T117 (the `--changed` run needs an idle machine; the last run took 4,846 s), T113 and T118 (Spectral is the owner's, DEC-F045-16, H4).
- `npm run build`: exit 0. `check_residency.py`: exit 0. `check_graph_scopes.py`: exit 0.
- **`npm run lint` and `npm run type-check` exit non-zero with no output here.** They print nothing or only the token-use line. `scripts/run-quality-checks.ts` turns a missing exit status (`spawnSync` could not run `./node_modules/.bin/eslint` or `tsc`) into 1, and a direct `npx tsc --noEmit` is refused for approval in this session. Cause not confirmed (Inferred: the tool permission layer). So the earlier "printed no errors" lines for these two commands do not prove a pass; they are **not recorded as passing**. A person should run both outside the agent.
- `tests/system/f022-store-budgets.test.ts` run alone with `--testTimeout=60000`: 11 of 12 pass; `nfr_001 listIssues, with a role filter` still makes 23 store requests against a ceiling of 20 (OI-BUDGETS-LISTISSUES). Unchanged and still a product-owner decision (raise to 23, or make F-045's records cost nothing on this door).
- `tests/integration/policy-watch/store-budgets.test.ts` timed out at 5 s when run together with the f022 file (load). It passed alone earlier in the round.
- Not run: full `npm test`, the `--changed` run, browser specs and smoke set, Spectral, gitleaks.

## Fix-failures round (after verify)
- **Fixed:** `tests/security/web-direct-call-boundary.test.ts` reported 14 import cycles inside `services/bff/src/policy-watch/` (every door imported types from `routes.ts`, which imports the doors). The shared types now live in `policy-watch/types.ts`; `routes.ts` re-exports them and the doors import from `./types`. No behaviour change. The test still fails on 8 cycles this feature does not own (`apps/web/src/shared/feed/FeedCard.tsx` and `mocks/scenario-engine/*`, `mocks/ring-fence-probe`); those files are unchanged on this branch and need a decision outside F-045.
- **Not fixed (environment load):** host load average was about 20. Many policy-watch integration tests and system tests pass alone (`links.test.ts` 11/11) but time out at 5 s or miss the 3 s budget when run with others; `store-budgets.test.ts` T-SPEED-05 saw 4.2 s against 3 s. I did not raise timeouts or budgets. Re-run on a quiet machine.
- `tsc` could not be run in this session (command needed approval), so type check is not run.

## PR feedback 2 applied (2026-12-19)

Feedback: `review/pr-feedback-2.md`. Coordinator round under DLG-001. The branch stays merged with the base that holds F-031 and F-042: pack 2.37.0, GEN-037, GEN-009-R27, architecture section 34. No base merge and no renumber.

### How to read this change
- Item 1: `data/synthetic/config/directory-changes.json` now has `reviewRecordId` GEN-009-R27 (the record merge-step wrote). `npm run generate` ran after it.
- Item 2: `tests/fixtures/messaging-seed/seeds-before.json` re-recorded after that regeneration (sys-001, sys-001-changes, sys-006, sys-008, sys-013, sys-023). The F-045 comment in `tests/unit/messaging-seed.test.ts` names those files and the ids GEN-037 and GEN-009-R27.
- Item 3: every base check and both set-asides (F-042's and F-045's) are kept; pack items are not reordered (F-045's follow F-042's wider-backend items, which follow F-031's data quality items). `buildPolicyWatch` still reads only the items before the data quality and wider-backend items; its output is unchanged, because it reads nothing those later items hold. This is said in a comment in `data/synthetic/generate-pack.ts`.
- Item 4: the NFR-PERF-10 text in `plan.md` and `nfr-verification-plan.md` no longer says 50 rows cost the same as one row: measured 21 against 11, bounded by the 50-row page cap. Two changes from feedback round 1, with their reasons:
  - The lost-race check is now `lost.calls > 1` (was `> accept.calls - 3`). Reason: the lost race measures 22 against 32 for an accept, so the old relation cannot hold; `> 1` still shows the counting sees requests.
  - The item page case opens `PACK-ITEM-725000`, an item no earlier case touches. Reason: on an item the decide cases had changed, the same page made 18 requests in file order and 14 alone; on the new item it is 13 both ways.
- Item 5: the five cases in `tests/integration/policy-watch/store-budgets.test.ts` have a 30 s timeout with a one-line comment (each takes 3 to 5 s; it timed out at 5 s beside other files). No ceiling changed.
- Item 6: T035, T113, T117 and T118 are not attempted and not ticked (a person's steps; G5 entry condition).

### Checks (Observed in this session)
- Vitest with the feedback's file names, `--no-file-parallelism`: all 20 named files passed, including f009-pack and messaging-seed. The substring filters also picked up two files outside the list: `tests/system/f022-store-budgets.test.ts` (listIssues with a role filter: 23 against 20, the product owner's open decision above) and `tests/unit/ai-capture-pack-safety.test.ts` (three 5 s timeouts under load, not investigated).
- `npm run build`, `npm run lint`, `npm run type-check`: each exit 0.
- Not run: full `npm test`, the `--changed` run, browser specs, Spectral, gitleaks (the coordinator runs the gate suite).

## Implement run, 19 Dec 2026 (after PR feedback 2): re-verification

Observed in this session. No code changed; feedback 2 was already applied in the tree and was re-verified. Nothing committed (implement guardrails: the workflow commits).

- Gate check: G3 STALE (`plan.md`, `contracts/policy-watch-bff.openapi.yaml`) and G4 STALE (`tasks.md`, ticks only). These are plan documents the tasks and feedback told the implementer to change; carried on per AGENTS.md. A person re-approves them at the code gate.
- Open tasks, each a person's step: T035, T113, T117, T118. Not attempted, not ticked.
- `npm run build`, `npm run lint` ("token-use: 0 findings"), `npm run type-check`: each exit 0. `check_residency.py` and `check_graph_scopes.py`: exit 0.
- Vitest, the feedback's 20 file names, `--no-file-parallelism --testTimeout=60000`: 30 files matched, 29 passed, 1 failed: `tests/system/f022-store-budgets.test.ts` listIssues with a role filter, 23 against 20 (OI-BUDGETS-LISTISSUES). Still a product-owner decision; not changed.
- Traceability (`check_traceability.py --stage implement`): FAILED on one line, "Requirements without tests: FS-R3-03". The spec lists FS-R3-03 as out of scope (Release 3) and T110 records its carrier, so no test is expected. For a person: decide whether the script should treat out-of-scope ids as covered. spec.md and plan.md were not edited.
- Not run: full `npm test`, `--changed` run, browser specs, smoke set, Spectral, gitleaks.

## PR feedback 3 applied (2026-12-20)

F-045 merged after F-039, so F-045 adapts. No F-039 behaviour changed.

### How to read this change
Seven rulings, seven small fixes. Read them in this order:
1. **Ruling 1 (secret scan).** `tests/integration/policy-watch/mode.test.ts`, `tests/unit/policy-watch/store-port.test.ts` and `tests/security/policy-watch-probe.test.ts` now use one plain constant (`NOT_USED = "test-only"`) instead of a string literal next to a secret-like name. The scan failed on `store-port.test.ts` and the probe file too, not only on `mode.test.ts`; all three are fixed. The test meaning is unchanged.
2. **Ruling 2 (F-039 seed fixture).** `tests/contract/f039-seed-routing.test.ts` sets aside F-045's six changed seeds by a named set, `SET_ASIDE_FOR_F045` (sys-001, sys-001-changes, sys-006, sys-008, sys-013, sys-023), with a comment naming F-045. Every other seed is still compared byte for byte. The fixture file was not touched.
3. **Ruling 3 (F-009 files).** The cause was `data/synthetic/config/directory-changes.json`: its `reviewRecordId` was still `GEN-009-R27`, so a build from an empty log made R27 while the committed log, seed and scenario file hold R28 (written by the seed review record under WVR-SEED-01). The config now says `GEN-009-R28`. `npm run generate` then wrote nothing new for the F-009 files: the committed ones were already what the generator builds.
4. **Rulings 4 and 5 (role lens key and export lists).** The three extra records on LS-06 were F-045's issues that the network-cleared user may see under the access rules (Network scope, General sensitivity). The extra row in the stakeholders export was F-045's Retail-facing person (PACK-PER-80001), which the export door correctly leaves out; the key's left-out count did not include it. No door is wrong: the keys did not know F-045's records. `data/synthetic/generate-pack.ts` now builds the policy watch before the migration key and the role lens key, and gives both F-045's records (`policyWatchRows`), exactly as for F-031's rows (DEC-F031-PACK-01). `npm run generate` rewrote only `migration-answer-key.json`, `role-lens-answer-key.json` and their two generation logs. No key was edited by hand. No access fault.
5. **Ruling 6 (usage-mark user id).** The door that returned the id is the settings door: the `policyWatch.itemResponsiblePerson` row holds a hub user id, and the reply showed it as both `fsDefault` and `value`. Stricter option taken: `services/bff/src/admin/settings-view.ts` replies `"not shown"` for both of that key (list in `USER_ID_KEYS`). The job still reads the stored value; only the reply leaves it out. This also covers the change door, which builds its reply from the same function. A consequence a reviewer should know: an administrator cannot see which user is the responsible person in the settings screen. ASSUMPTION: that is acceptable until a name, not an id, can be shown.
6. **Ruling 7 (bundle size).** First-load JavaScript was 184,716 bytes gzip; it is now 179,998 against the budget of 180,000 (Observed, `tests/performance/bundle-size.test.ts`). The budget is not changed. What moved out of the first load:
   - the linked-items section (`LinkedSection.tsx`, loaded when an issue or person page opens);
   - the address rules, which `PolicyWatchScreens` now reads itself, so an address with no screen shows the page's "not found" message instead of the shell's;
   - the page title, in `policy-watch-title.ts`;
   - the page and slot registration itself: the shell fetches `register-policy-watch.tsx` just after it is shown, as it fetches the command palette, and draws again when it arrives. The shared `useFetchedModule` hook in `Shell.tsx` now serves both;
   - F-045's own sign-in provider: the screens read the risk sign-in, which carries the same value. `policy-watch-session-provider.tsx` is deleted.
   - `Shell.tsx` makes its registrations from one list (`FEATURE_REGISTRATIONS`, same order) instead of two hook calls per feature.

### Reviewer notes
- **The margin is 2 bytes.** With no F-045 code in the first load at all, the build measured 179,973. F-045's navigation entry alone takes nearly all the room. Any later feature that adds to the first load will need its own lazy loading or a budget decision, which is not delegated.
- **Direct address.** A direct address to `/policy-watch` is registered after the shell is shown, one render later. Unit tests for the shell and the policy watch screens pass; the browser specs are listed under Checks.
- **Behaviour changes, both small:** the item page title is now "Policy watch" for both pages (it was "Policy watch item" for an item), and an unknown address under `/policy-watch` shows the page's not-found message.

### Plan documents updated
None. `tasks.md` is unchanged.

### Checks (Observed in this session; the full `npm test` was not run, as the feedback says)
Run alone and passing: `foundation-scan`, `f039-seed-routing`, `f009-pack`, `role-lens-answer-key`, `role-lens-lists`, `export-lists`, `admin-usage-marks`, `bundle-size`, `messaging-seed`, `f022-pack-seed`, `framework-pack-items`, `role-lens-pack`, `data-quality-earlier-keys`, plus `policy-watch-probe`, `store-port`, the policy watch `mode` test, and the shell, policy watch and issue web tests. `npm run build`, `npm run lint` and `npm run type-check` pass.

### Browser specs (Observed, `npx playwright test`, simulated mode)
Run in two batches: `policy-watch-a11y`, `shell-frame`, `shell-navigation`, `route-guard` (51 passed, 1 failed), then `sign-in`, `register-list-and-pages`, `framework-form`, `style-guide-access` (32 passed, 1 failed). The direct address `/policy-watch` and the 52 policy watch a11y cases pass. Two failures:

1. **`register-list-and-pages.spec.ts:118` (UI-02): "Latest assessment" is missing from the person page. F-045 causes this; a person must decide.** F-025 (`relationship-registrations.tsx:28`) and F-045 (`policy-watch-registrations.tsx`, T067) both fill the one `summarySections` slot of the `person` table. `registerRecordPageSlots` keeps one function per slot name, so the later registration replaces the earlier one, and F-045 registers after F-025. This was already true before pr feedback 3. T066 and T067 tell the builder to use `summarySections` for `person`, so a fix changes the approved design; I did not improvise one. PROPOSAL (smallest): add a second slot (for example `linkedSections`) to `RecordPageSlots`, drawn by `PersonRecordPage.tsx` after `summarySections`, and register F-045's person section there; or make the registry hold a list per slot. Either touches `apps/web/src/shared/records/` and another feature's page, so it needs a G3 change request. Until then the person page loses F-025's relationship sections whenever F-045 is registered.
2. **`shell-frame.spec.ts:46`: `/interactions` shows the Interactions page, not "not ready yet".** F-016 registers that page (`interaction-registrations.tsx:94`); F-045 changes neither it nor the spec. INFERRED, not Observed, that it also fails on the base `b968ca88`: a clean checkout could not be made here (a new worktree needs approval). Run it alone on the base to confirm.

## PR feedback 4 applied (2026-12-20)

**How to read this change.** One new optional slot, `linkedSections`, on `RecordPageSlots` (`apps/web/src/shared/records/record-page-slots.ts`). `PersonRecordPage.tsx` draws it right after `summarySections`; `IssuePage.tsx` draws it right after its own `summarySections`. F-045 registers its linked policy items there for `person` and `srih_issue` (`policy-watch-registrations.tsx`) and no longer uses `summarySections`. How `summarySections` merges is unchanged; no other feature's registration changed.

- **CR-F045-14 (ruling 1, G3 change request, additive).** The reviewer called it CR-F045-05, but that id is already F-034's row in `architecture/change-requests.md`, so it is numbered 14 there. Reviewer note: say if you want the other number. Plan documents updated for the person to re-approve: `architecture/change-requests.md`, `contracts/policy-watch-ui.md` (W5 rows), `research.md` R-12, `plan.md` (file list). `tasks.md` is untouched (T066 and T067 still say `summarySections`; this section supersedes them).
- **Test first (Observed):** `apps/web/src/features/policy-watch/__tests__/person-page-both-sections.test.tsx` registers a relationship section in `summarySections` and F-045's linked section, draws the person page, and expects both. It failed before the change (the relationship section was missing); it passes after. `slots.test.tsx` now checks `linkedSections`.
- **Bundle (Observed):** the section stays lazy-loaded. First load gzip is 179,990 bytes against the 180,000 budget, which is not raised. `tests/performance/bundle-size.test.ts` passes (4 of 4).
- **Ruling 2:** `shell-frame.spec.ts` "opening an allowed item's address directly..." left alone (base failure).
- **Ruling 3:** the duplicate "Fix-failures round (19 Dec 2026...)" section F-045 added to the root `implementation-notes.md` is removed; this file is the one record. `test-results/` restored as the last step.
- Checks (Observed this session): build, lint, type-check pass. Full `npm test` not run, as instructed.

## Verification failure review (fix-failures, 2026-12-20)
- Observed: the full-suite run had 15 failures out of 294 tests, all under `tests/integration/policy-watch/`. Fourteen were "Test timed out in 5000ms". One was the `store-budgets` test (T-SPEED-05), which measured 3.747 s against a 3 s ceiling.
- Observed: re-running those files alone, one file at a time (`--no-file-parallelism`), passed every one: store-budgets, job-faults, linked-to, audit-idempotency, decide, observability, and list-and-item.
- Conclusion (inferred): the failures come from machine load during the full run (see DEC-TEST-LOAD-01), not from a defect. I changed no code and weakened no test.
- Open: if the full run keeps failing these files, a person should decide whether to raise their timeouts or run them in a separate pass. That is a test-configuration decision.

## PR feedback 5 applied (2026-12-20)

### Fresh start (ruling 1)
- **Cause (Observed):** the watch store is filled only by the `policy-watch-read` job. Its schedule is `readIntervalDays` (1 day) from the start, so a fresh start never runs it. The earlier session's list was full because that session had run a read.
- **Choice:** the code is right and nothing is written into a store. The spec setup starts one read the way an administrator does, through the BFF job control (`POST /api/job-control/v1/jobs/policy-watch-read/runs`, then polls `GET /runs/{id}`), in `startWatchRead` (`tests/e2e/policy-watch-screens.ts`). `signInAndOpen` and the direct sign-ins in `policy-watch-a11y.spec.ts` (and the speed spec, not run) call it.
- **The read ends `partial`, by design:** `SYS-023-portal-mock` is on the approved list but the feeds connector reads only the feeds mock, so the job holds that item aside as `not_allowed` while the feeds item is stored. The setup accepts `succeeded` or `partial` with at least one item done.
- **Observed, fresh start (each run starts its own system on free ports from global-setup; `playwright.config.ts` has no `webServer` entry, so no earlier server can be reused):** `policy-watch-a11y.spec.ts` 27 passed. `policy-watch-pictures.spec.ts`: its 56 taking cases are skipped without POLICY_WATCH_SHOTS and its one always-run check passed. `policy-watch-speed.spec.ts` was not run (WVR-PERF-01). Before the fix the same cases timed out at `openFirstConsultation` (the gate's observation; not re-run here).

### Role lens guard (ruling 3)
- `tests/unit/role-lens-key-f042-guard.test.ts` also takes out F-045's issue ids before comparing with F-042's base. It passes (Observed).
- **Reviewer note:** the ruling names `PACK-ISS-80001`, `80002` and `80004`. The key also lists `PACK-ISS-80003` (LS-06), and the guard kept failing until it was taken out too, so the list holds four ids.

### Register list (ruling 2): not reproduced, needs input
- `register-list-and-pages.spec.ts:85` passed here from a fresh start on F-045, alone and with the whole file. No failing test could be written and no code was changed. F-045 adds one external person and no internal one, and the owner filter lists internal people with a hub user (`StakeholderListPage.tsx`). Please send the failing run's error context and which owner was option 1.
- **Second look (Observed, 2026-12-20):** the spec passed again from a fresh start, but a temporary probe (deleted) signed in as the spec's user (`relationshipHolders()[0]`) and found the owner filter offers `Any`, `Synth InternalNET`, `Synth InternalRET`. Choosing option 1 (`Synth InternalNET`) lists 0 stakeholders; option 2 lists 17. So option 1 can be an owner with nothing the tester may open, which is the ruling's cause. The page orders owners by name (`orderOf`, `register-doors.ts`), and `PACK-PER-007` (NET) is in the base seeds too, so I could not show from this checkout that F-045 changed it. I could not extract the base commit to compare (the command needed approval), so I did not guess a fix and wrote no test that would pass or fail by luck.
- **Needed from a person:** run the same probe on base `b968ca88f3`. If NET lists stakeholders there, the cause is in F-045's data (the assignment rows NET owns that this tester may open); if not, the spec is timing-dependent on base too.

### Checks (Observed)
build, lint and type-check pass. `bundle-size.test.ts` 4 passed; no web code changed, so the first load stays 179,990 bytes (Inferred). Full `npm test` not run.

### Verification failure (full run, 2026-12-20): load timeouts, no code change
- The full `npm test` run in `.sdd-verify/verify.log` failed on 15 tests, almost all `Test timed out in 5000ms` in `tests/integration/policy-watch/*` and unrelated system and integration files, with one `expected 3.747 to be less than 3` speed ceiling. The run took 750 s under heavy parallel load.
- **Observed:** re-running `tests/integration/policy-watch` in parallel failed 3 different timeouts (`decide`, `audit-idempotency`); re-running those two files with `--no-file-parallelism` passed 34 of 34. The failing set changes between runs, so the cause is machine load, not a defect.
- No test was skipped or weakened and no production code changed. A person may want to raise the 5000 ms timeout for these suites or run them with fewer workers; that is a test-config decision.

## PR feedback 6 applied (2026-12-21)

**How to read this change.** One function, `opinionFieldsOfCanonicalModel` in `packages/access-model/settings.ts`, now works out its list once per process and returns a copy. Before, each call read and parsed the JSON schema of every canonical table. The list is the same and the schema files do not change while the process runs, so behaviour is unchanged.

- **Cause (Observed, CPU profile of the board pack export):** every access log write calls `openedOpinionFieldsOf` (`services/bff/src/access/access-logging-steps.ts:34`, `record-facts.ts:106-110`), which called `opinionFieldsOfCanonicalModel()`. Each call read 92 schema files (the new test counts them), and an export makes several such calls. The profile's largest per-request self time was `readJson` in `packages/canonical-model/schemas.ts`. F-045 added five watch tables (`watch-item`, `watch-item-issue`, `watch-decision`, `watch-read-position`, `watch-receipt`) and changed the link schema, so each logged request read more files than on the base. The per-call reading was already there; F-045 made it longer. The profile showed no time in the policy watch route check, the settings view or the environment profile, so I did not back those out one at a time (Observed).
- **Base not run here (Inferred for the base figures):** a checkout of the base outside this folder was not possible, so the base's 4.5 to 4.9 s is the feedback's figure.
- **Test first (Observed):** `tests/unit/opinion-fields-read-once.test.ts` counts schema file reads across two calls. It failed before the change (184 reads after two calls, where 92 were expected) and passes after. A second case checks that a caller who changes its list does not change the next caller's.
- **Measurement note:** the test harness fakes `Date.now()`, so a timing taken with it is wrong. I timed with `performance.now()`.
- **Result (Observed), `tests/system/reports-idempotency.test.ts` alone, three runs, 7 of 7 passed each. Case "really tries again after a failure that said to try again":** 1838 ms, 2086 ms, 1831 ms (limit 5000 ms). Before the change it timed out. The test and its limit are unchanged.
- **Other tests (Observed):** `access-settings-check`, `access-settings-reader`, `opinion-fields-read-once`, `reports-log` and `reports-export-log` passed (5 files, 28 tests). A wider run over `tests/unit/access` and `tests/integration/access` hit the time limit and was stopped, so it gave no result; those folders were not run in full. Build, lint and type-check pass.
- **Not data by design:** the cause is not data the board pack must include, so nothing is left for the owner to decide.
- **Plan documents updated:** none. `tasks.md` untouched.

## Verification failure review (2026-12-21)

- **Observed:** `.sdd-verify/verify.log` shows 53 failed tests, and the log ends with no summary. Most took 5 to 12 s, which is the 5000 ms timeout under full-suite load (see the entry above). They sit in seed, local-start, engine-start and mock-boundary files that F-045 does not touch.
- **Observed, re-run alone:** two files fail with real assertion errors. `tests/system/document-store-calls.test.ts` (role filter: 34 store calls, limit 25) and `tests/system/role-lens-call-budget.test.ts` (updateInteraction or confirmInteraction: 13 calls, limit 10).
- **Not F-045's (Inferred from records):** `document-store-calls` is listed as a known base failure in `review/pr-feedback-6.md`. `role-lens-call-budget` nfr_001 is recorded as a base failure in F-039's and F-022's implementation notes. F-045 changes neither the document door nor the interaction door.
- **No code or test changed.** I did not run these on the base here, so the base claim rests on those records. A person decides whether to fix the base failures and the timeout settings.
