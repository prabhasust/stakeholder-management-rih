# Independent review: pr gate

Pass: 1

Blocking findings: 5

Gate check (G4, `--no-chain` not used): G3 STALE for `data-model.md`, `plan.md`, `contracts/admin-answer-key.schema.json`, `contracts/cross-feature-deltas.md`; G4 STALE for `tasks.md`. Expected per AGENTS.md (T001 to T006 and T014 told the implementer to update the plan files; `tasks.md` gained Phase 13, T041 to T043, from convergence). Listed first as required: a person re-approves them at this gate. I relied on the G0 to G4 records for earlier gates.

Human-owned files differing from the run's start: `governance/approvals/**` (GEN-025, GEN-009-R15, G2 to G4), `governance/decisions/**` and `governance/stops/**`. Commit messages show person-authored changes (product owner, coordinator). Not run-authored; not findings. `AGENTS.md`, `CLAUDE.md`, `.github/**`, `prompts/**`, `.claude/**` untouched.

Tests run (Observed, this session, narrowed per WVR-E2E-01): `admin-area`, `admin-pack`, `admin-answer-key`, `admin-contract-deltas`, `commitment-pack`, `relationship-pack`. 85 of 89 pass; 4 fail, all in `tests/contract/admin-contract-deltas.test.ts` (the T-ACTR-01 parts named "green after T020" and "green after T026"). Build, lint, scan, the browser smoke set and the full `npm test` were not run by me; `implementation-notes.md` says they have not run either.

## Blocking
- `specs/034-administration/tasks.md` lines 82 to 165 (T018 to T040): 23 of the 40 approved tasks are unticked and not built. Observed: `apps/web/src/features/admin/` holds only the shell (`AdminArea.tsx`, paths, registry, registrations, generated `admin-types.ts`); there are no section pages (Reference lists, Settings, Usage, Success measures), no Access report page beyond a placeholder (`AccessReportPage.tsx`, "a placeholder until T037"), no BFF admin routes, no migration script, no `docs/runbook-f034.md`, and only one admin browser spec (`tests/e2e/admin-shell.spec.ts`). The pack contract and mock rules exist, but no caller can use any admin function. FR-001 to FR-005, FR-008 to FR-020, FR-023 to FR-028, FR-030, FR-032, FR-035 and FR-036 and user stories US1 to US6 and US9 have no working behaviour. Approving this would merge a feature that delivers its data and shell and none of its screens. Fix: finish T018 to T040 (the notes suggest four more runs), or a person explicitly re-scopes the feature and records it in an approved change request.
- `tests/contract/admin-contract-deltas.test.ts` lines 86 to 94 and 110 (T-ACTR-01 D-06, D-15): the test fails on this branch (4 failures: `ReferenceValueChange.active` not declared, no `reorderReferenceValues` door, no `RecordView.referenceNames`). These are the tests that prove FR-002, FR-003 and FR-005 contract changes; they go green only with T020 and T026, which are not done. A failing test the feature added is a red build. Fix: build T020 and T026, then run the suite green.
- `governance/stops/2026-12-10-F-034-converge-not-ready.md` and `governance/packs/034-administration/G6-pack.md`: convergence says `tasks_appended`, "Needs input", with three contradictions. Per the pack, the green claim cannot be made: "Full-suite state: unknown; roughly 80 reds only sampled". The implementer verified only a handful of the previously red files after the GEN-025 records appeared (`capture-r1`, `register-hidden-levels`, `ask-suggested-questions`). Fix: T043, a full `npm test` run after the records exist, with the result recorded.
- `specs/034-administration/implementation-notes.md`, deviation A-T015-01 and T041: the seed stores `commitment.reminders` as F-021's object form `{"offsetsDays":[-7,-1,0],...}`, while the approved `data-model.md` §4 and CR-12 say `[7,1,0]`. A person must decide (the migration's "already `[7,1,0]`" check and the settings catalogue depend on it). It is an undecided item a person owns. Fix: record the decision (T041), then align the plan files or F-021's contract.
- `tests/system/interaction-types-topics.test.ts` (two tests, `fr_026 ...`): fail with 503 since the records mock judges interaction types against reference rows (RS-26) while the BFF `interaction-types.ts` still reads the F-016 setting. This is a regression in a merged feature's behaviour, caused by this branch, and its fix is a scope choice the implementer correctly did not make. Fix: person chooses (a) change the tests to use F-034's door after T020, or (b) keep the setting as a second source in the mock (T042).

## Worth fixing
- `tests/unit/bff-send-correlation.test.ts` (T017): the notes say it was written after the code change, so it was not seen to fail first (the "tests first" rule in AGENTS.md). Write down that exception in the pack, or temporarily revert the 4-line change to show it fails.
- `test-results/register-duplicate-timing.json`: an uncommitted timing artefact modified by a test run, not part of F-034 (84 lines changed). Revert or leave out of the commit.
- Rule ids RS-25 to RS-28 are used in code, while approved plan documents and `tasks.md` still say RS-20 to RS-23 (notes: "Deviations"). A person should rename the ids in the plan files at G5, or the traceability will not match the code.
- Pack version 2.19.0 and contract versions F-005 1.5.0 and register 1.3.0 differ from D-03 and D-06 (taken by other features). Sound as recorded, but approve them as one list.
- `tests/support/build-state-scan.ts` now lets files under `features/admin/` use the word "not-merged". It is narrow and explained (A-T017-02), but it relaxes a guard; the approver should confirm it.
- `uat.md` is marked draft and says the screens are not built; it cannot be run until T018 to T040 are done.
- The "How to read this change" in `implementation-notes.md` (item 3) says the run stopped after T008 and T009 to T040 are not started. That no longer matches the diff (T009 to T017 are done). Update it.
- Slow tests (`flows-seed-reconcile`, `generate-directory`, `access-offline`) time out under load; `access-offline` has not been re-run alone. Re-run it on its own.

## Checked and found sound
- Change matches the tasks: the code that exists maps to T001 to T017; no unrequested features found. Commits follow the one-task rule loosely (the history is `wip` snapshots from cloud runs, not `T### [FR-###]` commits). Not a finding for this gate, but the approver should know.
- Pack output (T014, T015): `admin-pack`, `admin-answer-key` and the pack-count tests pass (Observed). `commitment-pack` expects 109 commitments and `relationship-pack` 602 assessments, with the cause (F-034 migrated commitment and two `cooling` assessments) explained; the test changes are deliberate and tighten, not loosen, nothing (the 64 and 594 checks are unchanged).
- Shell and access rules (T016, T017): `admin-area` tests pass; each non-holder role has a refusal case; the Admin item is gated by F-010, not by the browser.
- No secrets, no real data, no connector set to live, and no region outside Australia found in the changed files (Inferred from the diff listing and the notes; not a full scan, because the security scan was not run).
- Protected files: no human-owned file was changed by the run itself. GEN-025 and GEN-009-R15 review records were written by a person.
- The implementer's stops were honest: they did not write approvals and did not loosen failing tests.

## Assumed defaults for the approver
| Item | Default taken | Note |
|---|---|---|
| Rule ids | RS-25 to RS-28 | Rename in plan files at G5 |
| Pack version | 2.19.0 | After F-026's 2.18.0 |
| `commitment.reminders` form | F-021 object form | Blocking until decided (T041) |
| Reference-table types | 7 interaction types incl. `fax` | Keeps the "nothing lost" count |
| Item ids | `PACK-ADM-NNNN` | Lets tests separate F-034 rows |

Verdict: Not ready, 5 blocking. The foundation (contracts, mock, connector, access rules, pack, shell) is sound; the user-facing feature is not built.
