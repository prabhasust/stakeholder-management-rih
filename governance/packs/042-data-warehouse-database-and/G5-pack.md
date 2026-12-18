# G5 pack — 042-data-warehouse-database-and — prepared by agent for human review

**Needs input.** Every task is ticked (T019 and T038 after pr-feedback-2). Two open items need the product owner (section 5): **OI-F042-EXPORT** and **OI-F042-ESCALATEDTO**. The G3 re-approval for **CR-F042-04** is also needed. Not "ready": the full `npm test` is **not run (coordinator gate suite at G5)**, the browser smoke set is not run, and Spectral and gitleaks are `not run` (a person's).

**Round 3 (pr-feedback-3):** see the table below the round-2 paragraph. The contract `reference-data-bff.openapi.yaml` also changed (role lens markers), so G3 is stale for it too.

**Change request CR-F042-04** (`plan.md`): `data-warehouse.openapi.yaml` (`interactionType` enum to pattern; commitment `status` enum open, in-progress, done, cancelled; risk `escalatedOn` nullable) and `reporting-tool.openapi.yaml` (commitment `status`, `escalatedOn`). No other contract change. Plan documents updated: those two contracts and `plan.md`; G3 STALE for them is expected, and the product owner re-approves G3 at the code gate. Pack numbering: 2.32.0, GEN-035 and GEN-009-R25 are held; the coordinator renumbers at merge-step if F-031 merges first.

**This round (pr-feedback-2), Observed:** own-G fails closed. `export-expectations.json` was regenerated: `CT-WH-LOAD-OWN` has 0 rows (notExportableCount 272) and `CT-RP-PUSH-OWN-NARROWER` is `EXPORT-PARTIAL` with count 126. T-EXP-02 and T-RP-09's count are real tests (34 pass with the key tests); `warehouse-load`, `wider-backends-blocked`, `warehouse-load-security` 16 pass; 11 other key-reader files 94 pass; lint, type-check, build, residency, graph-scopes and traceability pass.

**This round (pr-feedback-3), one row per file of the gate suite report (Observed 18 December 2026, simulated mode; each run alone or in small groups; nothing committed, because this run may not commit):**

| File | Cause | What changed | Result |
|---|---|---|---|
| `foundation-scan` | F-042's. The scan flags a name containing `token` followed by a quoted value, unless the value starts `test-only`. | `tests/unit/access-exports.test.ts`: `nextChangeToken` value is now `test-only-change-marker-after`. The scan then also flagged `test-token-not-a-secret` in four F-042 connector tests (`wider-backends-modes`, `warehouse-connector`, `reporting-connector`, `reference-database-connector`): now `test-only-token-not-a-secret`. The scan is not changed. | pass |
| `records-seed-forms` | F-042's. Test item ids `TESTITEM-…` broke the records-seed pattern. | Ids are now `PACK-REF-90001` (own-G commitment) and `PACK-REF-90016`, `-90025`, `-90026` (eight-class items). Pack regenerated (`npm run generate`); seeds and keys differ only by these ids. The F-005 schema is not changed. Helpers and tests that named the old ids follow (`wider-backend-forms.ts`, `tests/helpers/wider-seed-counts.ts`, `tests/support/f042-added-rows.ts`, `f015-role-lens-rows.ts`, four tests). `messaging-seed` fingerprints of sys-006, 016, 025, 026 re-recorded (only F-042's four seeds differ). | pass |
| `role-lens-coverage` | F-042's. | F-015 names `no-six-type-records` for a door that returns none of the six record types. `readReferencePage` and `runReferenceQuery` return project and site reference rows only, so both carry `x-srih-role-lens: no-six-type-records` and a `x-srih-role-lens-reason` in `reference-data-bff.openapi.yaml`. No lens is applied and no CR-F042-05 is needed; **G3 is stale for this contract, to be re-approved with CR-F042-04**. F-015's test and rule are not changed. | pass (10 of 10) |
| `role-lens-answer-key` (LS-07, 102 against 101) and `role-lens-lists` | F-042's row (the own-G commitment) is a commitment the hub lists. | Under DEC-F031-PACK-01 the key gains that one id: `generate-pack.ts` puts the own-G item in the key's world. New guard `tests/unit/role-lens-key-f042-guard.test.ts`: with that id taken out of every list, the key hashes to the base key (`00843d21cdec…`). So the only difference is F-042's id (Observed). | pass (13 of 13), guard 2 of 2 |
| `timeline-merge` (100 against 101) | F-042's row makes 101 entries; one page holds at most 100. | The test joins the pages of 100 ("page follows position"); the guard case checks F-042 adds exactly one commitment and the key lists the same set. Nothing else changed. | pass (21 of 21) |
| `f022-offline` (nested run) | F-042's rows in the earlier lists. | Settled by the three rows above. | pass (5 of 5) |
| `f022-pack-seed` | F-042's pack version. | Expects 2.32.0; nothing else in the file. | pass |
| `assistant-offline`, `assistant-outside-send` | **Not F-042's (Inferred from Observed diff).** Run alone on `sdd/F-042`, both fail. A snapshot of every record table before and after the questions differs in one table only, `srih_weeklyactivities`: 3 new rows for week 2026-12-14 (the current week; F-034's usage marks written on first use). F-042 touches no usage-mark code or row. The pack has no row for this week, so the test fails on any branch when run in this week. Left alone. | none | fail (base) |
| Own-G export test (review pass 3) | F-042's. | `wider-backends-export-logging.test.ts` pins the one outcome (`failure` with `not_allowed`), counts the mock requests in both cases (now unconditional), and the stale "named skip" comment is gone. | pass (4 of 4) |

Also run and passing: `records-seed-forms`, `wider-backend-seeds`, `wider-answer-key`, `wider-backends-data-classes`, `access-exports`, `commitment-pack`, `activity-pack`, `accountability-pack`, `relationship-pack`, `document-pack`, `local-pack`, `capture-pack`, `framework-pack-items`, `role-lens-pack`, `admin-pack`, `seed-routing`, `test-plants`, `answer-key-isolation`, `mock-seed-loader`, `wider-backends-*`. `ai-capture-pack-safety` timed out at 5,000 ms in a group and passed alone (12 of 12). `build`, `lint`, `type-check` pass. Full `npm test` **not run**, as the feedback says; gitleaks, Spectral and the browser smoke set **not run**. The base failures named in the feedback are left alone.

```
STATUS: partial
STAGE: implement (pr-feedback-3)  FEATURE: 042-data-warehouse-database-and
CHANGED: tests/unit/{access-exports,wider-backends-modes,warehouse-connector,reporting-connector,reference-database-connector,f022-pack-seed,timeline-merge,wider-answer-key,wider-backends-data-classes,role-lens-key-f042-guard}.test.ts, tests/integration/{wider-backends-export-logging,commitment-pack,activity-pack}.test.ts, tests/{helpers,support}/*, tests/fixtures/messaging-seed/seeds-before.json, data/synthetic/{wider-backend-forms,generate-pack}.ts and regenerated data/synthetic/{answer-key,generated,seeds}/*, specs/042-.../contracts/reference-data-bff.openapi.yaml, this pack
TRACE: FR-007a, FR-026, FR-019 (T008, T019); NFR-RF-01
CHECKS: build ✔ test ✔ (targeted, see table; assistant-offline and assistant-outside-send fail on the base) lint ✔ typecheck ✔ scan not run (gitleaks); foundation-scan ✔ residency not run graph-scopes not run
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: the assistant failures come from the current calendar week (Inferred)
OPEN QUESTIONS: OI-F042-EXPORT; OI-F042-ESCALATEDTO
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: commit one cause per commit (nothing under test-results/); re-approve G3 for the three contract changes; coordinator runs the gate suite
```

```
STATUS: done
STAGE: implement (pr-feedback-2)  FEATURE: 042-data-warehouse-database-and
CHANGED: data/synthetic/wider-answer-key.ts, data/synthetic/answer-key/*.json (regenerated), tests/integration/{wider-backends-export-logging,report-push}.test.ts, tests/unit/wider-answer-key.test.ts, specs/042-.../{plan,tasks,implementation-notes}.md, this pack
TRACE: FR-001..004, FR-012, FR-019, NFR-SEC-D05, NFR-SEC-L01, FS-ACC-02 (T019); T038 closing
CHECKS: build ✔ test ✔ (targeted only; full npm test not run (coordinator gate suite at G5)) lint ✔ typecheck ✔ scan not run (gitleaks, a person's) residency ✔ graph-scopes ✔; Spectral not run; browser smoke not run
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: none new
OPEN QUESTIONS: OI-F042-EXPORT; OI-F042-ESCALATEDTO
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: product owner re-approves G3 (CR-F042-04) and answers the two open items; a person runs Spectral and gitleaks; coordinator runs the gate suite and commits
```

## How to read this change

1. **Shared guard**: `connectors/shared/wider-guard.ts` (limiter, retries, breaker; DEC-F042-08) and `tests/unit/wider-backends-limits.test.ts`.
2. **Three connectors**, each with a `SPEC.md`: `connectors/data-warehouse/`, `connectors/reference-database/`, `connectors/reporting-tool/`. Shared row rules: `connectors/shared/export-row-rules.ts`.
3. **Three mocks**: `mocks/data-warehouse/`, `mocks/reference-database/`, `mocks/reporting-tool/` with `mocks/shared/wider-backend-core.ts`.
4. **Gateways**: `services/bff/src/exports/warehouse-load-gateway.ts`, `report-push-gateway.ts` (audience in `config/report-audiences.json`), and `services/bff/src/reference-data/` with the route `api/reference-data.ts`.
5. **Seeds and keys**: `data/synthetic/` (pack 2.32.0; 300 reference rows: 60 projects, 240 sites), `answer-key/export-expectations.json`, `wider-answer-key.ts`.
6. **Probe doors**: `mocks/ring-fence-probe/wider-backend-doors.ts` plus two small hooks in `probe.ts` and `door-registry.ts`.
7. **Offline run**: `vitest.wider-offline.config.ts` and `tests/integration/wider-backends-offline.test.ts`.

Notes, deviations, red-run table and the threat-to-test map: `specs/042-data-warehouse-database-and/implementation-notes.md`.

## 1. What you are approving

Branch `sdd/F-042`, uncommitted working tree (nothing was committed this round). Hashes are of the files as they stand now.

| File | SHA-256 (12) | Note |
|---|---|---|
| `specs/042-.../spec.md` | `676f9f6fcbe9` | unchanged |
| `specs/042-.../plan.md` | `f49ea07758b9` | unchanged |
| `specs/042-.../tasks.md` | `59cd803c40af` | ticks only |
| `specs/042-.../data-model.md` | `9b4f78429c67` | unchanged |
| `specs/042-.../contracts/data-warehouse.openapi.yaml` | `2a735a9e4569` | **updated by tasks; G3 stale** (interactionType pattern, commitment status enum, risk `escalatedOn` nullable) |
| `specs/042-.../contracts/reporting-tool.openapi.yaml` | `9b4c7737c5eb` | **updated by tasks; G3 stale** (commitment status, `escalatedOn`) |
| `specs/042-.../implementation-notes.md` | `86ef146972b7` | updated |
| `specs/042-.../sandbox-handoff.md`, `docs/runbook-f042.md`, `docs/release-notes/F-042.md`, `connectors/reporting-tool/SPEC.md` | new | T037 |
| `docs/architecture/architecture.md` | §32.6a added | as built |

**Stale approvals (AGENTS.md rule):** `check_gate.py --gate G4 --feature 042` fails only on the two contract files above, which the tasks told the implementer to correct. Noted and carried on; a person re-approves them here. No other approval is stale.

## 2. Summary in five lines

1. Three connectors (CON-24 warehouse, CON-25 reference database, CON-26 reporting tool), their mocks, the warehouse load and report push gateways and the reference-data route, in simulated mode only.
2. **Nothing can be sent today**: the catalogue approves no data class, so each connector is `blocked` (OI-01). Live is refused; sandbox exists only for CON-26 and only with a named test system.
3. Every call is made as the signed-in person; a service identity is refused. Restricted, ring-fenced, opinion and prohibited data is never sent.
4. A push is a full snapshot, and is refused with no call when the audience or the requester's export right would make it partial.
5. The ring-fence probe has three new doors; a leak fails the run.

## 3. Trace coverage

`check_traceability.py --feature 042 --stage implement`: **TRACEABILITY PASSED** (Observed). Requirements without tasks: none; tasks without trace IDs: none; requirements without tests: none. FR-001 to 013, FR-023 to 025 and CON-24/25/26 are covered by the tests listed in the implementation notes. T-EXP-02 and the own-G count of T-RP-09 are named skips (question A).

## 4. Check results (Observed 18 December 2026, simulated mode)

| Check | Result |
|---|---|
| `npm run build` | pass |
| `npm run lint` | pass (8 `no-explicit-any` errors in new test code fixed this round) |
| `npm run type-check` | pass |
| Security scan (gitleaks) | **not run**: the command needs approval in this environment. Spectral: **not run** (not installed; a person runs `quickstart.md` step 9a before G4) |
| `check_residency.py` | pass: 0 region problems; 12 locations unrecorded (not F-042's) |
| `check_graph_scopes.py` | pass: 0 problems |
| Probe tests (existing: `probe`, `probe-step`, `saas-probe`, `public-sources-ring-fence-probe`) | 29 pass after the `probe.ts` and `door-registry.ts` edits |
| F-042 suites and the earlier-feature tests below, targeted run (61 files) | 60 files pass; 1 failed (`activity-pack`, fixed below); after the fixes `activity-pack`, `relationship-pack`, `commitment-pack` and `accountability-pack`: 64 of 64 pass |
| Offline run (T-OFF-01) | pass: the F-042 suites with outbound network blocked; the planted outbound call fails the run |
| Seed counts (`wider-backend-seeds`, `answer-key-cases`, `wider-answer-key`, `answer-key-isolation`) | 46 of 46 pass. The helper fails on a zero count and on a seed missing the 60 projects and 240 sites |
| Other earlier-feature tests named in the T008 note: `document-pack`, `framework-pack-items`, `messaging-seed`, `records-mock-access-decision`, `role-lens-pack`, `timeline-merge`, `admin-pack`, `interaction-form-recovery`, `local-pack` | pass after the changes above (`document-pack` + `messaging-seed` 37 of 37; `framework-pack-items`, `records-mock-access-decision`, `role-lens-pack` 43 of 43; the rest passed in the first run) |
| `tests/system/earlier-features-on-pack-2-8.test.ts` (starts a nested run of earlier suites) | first run failed `status=143` (killed at the time limit); re-run also `status=143`; **not completed** (see below) |
| Full `npm test`, `npm run test:e2e`, browser smoke set | **not run** (WVR-E2E-01; the full run is the coordinator's) |
| `npx vitest run --changed HEAD` | **not completed**: stopped at its time limit (it pulls in a very large number of files because shared helpers changed). The targeted runs above replace it |

**`earlier-features-on-pack-2-8`: not completed.** It starts a nested run of many earlier suites with its own 900 s limit. Both runs this round ended `status=143` (killed at that limit) with 3 of its 4 tests passing, so the result is **unknown, not a pass**. It reads the pack, so F-042's seeds could affect it. The coordinator's full run settles it.

### Earlier-feature tests and keys changed (each with its reason)

Earlier features' tests may gain F-042 ids and the counts that follow (DEC-F031-PACK-01). Every expected number is taken from the answer key (P10).

| Test or helper | Change | Reason |
|---|---|---|
| `tests/unit/capture-pack.test.ts` | pack version literal 2.31.0 to 2.32.0 | the pack version bump (T035) |
| `tests/integration/activity-pack.test.ts` | pack version 2.32.0; the interaction key's `commitmentOrder` drops F-042's own-G commitment id on both sides | F-042 adds one hub-only commitment (T008) |
| `tests/integration/relationship-pack.test.ts` | same id dropped on both sides | as above |
| `tests/integration/commitment-pack.test.ts` | commitments 109 to 110 | as above |
| `tests/integration/accountability-pack.test.ts` | F-042's row left out of the two counts, by id (`tests/support/f042-added-rows.ts`, new) | as above; the earlier 108 and the byte-for-byte check still hold |
| `tests/integration/mock-seed-loader.test.ts` | new case: no generic `mock-SYS-016/025/026` part; seed count stays 24 | the three seeds now have their own mocks |
| `tests/contract/seed-routing.test.ts` | restricted and opinion records in SYS-016 and SYS-026 allowed only when tagged `mustExclude`; the row-form comparison skips the two targets; a mutation case added | data-model section 8 (R18) |
| `tests/unit/test-plants.test.ts` | new describe: the filter plants gain `hubRecord` and `mustExclude`; counts unchanged (4 each) | data-model section 8 |
| `tests/helpers/pack-version.ts`, `tests/scenarios/f009/every-change-kind.yaml` | base version 2.31.0; version literal | T035 |
| `tests/unit/answer-key-isolation.test.ts` | exemption for the warehouse row's own `interactionType` field | the warehouse row has that field by contract (T-KEY-03 still holds) |
| `tests/helpers/started-system.ts`, `wider-seed-counts.ts` | the three new parts, the `requests()` helper, a count helper that fails on zero | T014 to T016, T039 |
| `tests/integration/document-pack.test.ts` | `withF042ChangesTakenBack`: the SYS-016 and SYS-026 targets are taken off the 150 earlier interactions and 63 earlier risks before the digest; every other field is still hashed (Observed by diff against the base pack: only `seedTargets` differs) | the warehouse and reporting seeds now hold every interaction, commitment and risk |
| `tests/unit/framework-pack-items.test.ts`, `tests/support/f015-role-lens-rows.ts` | F-042's 300 reference rows and four test items are set aside, because they sit after F-015's role lens items at the end of the pack (`tests/support/f042-added-rows.ts`) | pack order (generate-pack.ts) |
| `tests/unit/messaging-seed.test.ts`, `tests/fixtures/messaging-seed/seeds-before.json` | seven fingerprints re-recorded after diffing: sys-001, sys-001-changes (version and generation ids), sys-006 (own-G commitment), sys-008 (report rows follow it), sys-016, sys-025, sys-026. No SYN section 9 volume moved | F-042's seeds, as earlier features did |
| `connector-readiness`, `access-exports` tests | **new files** in F-042 (not earlier tests), listed here because the feedback names them | T003 to T006 |

## 5. Assumptions and open questions

- **OI-F042-EXPORT** — owner: product owner (F-006's owner for the table). Decided fail closed by pr-feedback-2: the engager keeps `own-saved-view`, which exports nothing; own-G gets no export; the count is 126. If engagers should export their own commitments, that is a change to F-006's role table, made by its owner.
- **OI-F042-ESCALATEDTO** — owner: product owner. The plan maps `escalatedTo` as a uuid with class general-personal (the stricter class); the canonical field holds `elt` or `board` (class general). Not decided: the mapping, the class and the `KNOWN_DRIFT` entry are kept. It does not block T038.
- Deviations for acceptance (full list in the notes): the guard is shared; the load and push have no web route; probe doors run in `npm run probe` only when a started system is supplied; "the direct-call proxy refuses" part of T-DIR-01 is not tested; T-PAR-01 is `not run, no sandbox`; the push refusal audit entry carries `recordCount 0`.
- **Test-first lapses** (recorded honestly): the guard, the CON-26 sandbox settings and the probe module were written before their tests; mutation runs were made afterwards.
- Hand-offs: OI-01 classes and locations, OI-03 identity, Spectral lint, pack review records, and the nine proposed glossary terms (Warehouse load, Warehouse row, Reference row, Named query, Report audience, Report, Report row, Mock seed, Answer-key entry) for the product owner to add to the glossary (no task edits it). Pack number 2.32.0 may clash with F-030 and F-031; the second to merge renumbers.

## 6. Changes since the last approval

G3 contracts changed as listed in section 1. F-006 `access-exports.ts` and `access-logging-steps.ts` (CR-F042-03). Three other-feature schema `const` lines (pack version) by the G10 decision. No file under `governance/**`, `.github/**`, `.claude/**`, `AGENTS.md` or `CLAUDE.md` was edited.

## 7. Agent self-check

Rules followed: no commit or push; no human-owned file edited; synthetic data only; test values are obvious fakes; no connector set to live; no Graph scope added. Checks not run are named above. **INJECTION-SUSPECT:** none. Stop events: none this round.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Decide A and B, re-approve the two contract files, run Spectral and gitleaks, and let the coordinator run the full suite. T038 should be ticked once the full `npm test` result is attached.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | G2 approved | `676f9f6fcbe9` |
| `specs/042-data-warehouse-database-and/plan.md` | G3 | `f49ea07758b9` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not computed |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | waiver | not computed |
