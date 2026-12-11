# Specification Analysis Report — F-020 AI capture (inbound)

**Ready for review.** Read-only cross-check of `spec.md`, `plan.md` and `tasks.md` against constitution 1.6.0. Nothing in those three files was changed. Stage: analyze. Date: 2026-12-10. Protocol: `prompts/analyze-report.md` and `/speckit-analyze`.

Critical Issues Count: 0

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | MEDIUM | tasks.md L17 (WVR-F020-01 row), L44 (T004); plan.md L82, L404; G3.yaml notes | **Inconsistency.** tasks.md tells T004 to record that WVR-F020-01 is "not yet filed". The G3 approval record says the product owner filed it in `d64ed02a`. **Observed**: `d64ed02a` ("chore(governance): WVR-F020-01 …") exists, but only on `chore/sdd-factory-setup`. It is not an ancestor of `sdd/F-020`, and this checkout has no `governance/decisions/WVR-F020-01-*`. This is **not a constitution breach**: constitution §5 asks for a human-approved waiver with an owner, a compensating control and an expiry. The draft has all three, and the owner of P6 decided and filed it. | Change T004's wording to: "Filed in `d64ed02a` on `chore/sdd-factory-setup`; not yet on this branch". Keep the log writer simulated-only until the waiver is on the branch. A person decides when to bring the waiver commit in. |
| C2 | MEDIUM | tasks.md T034 (`FR-044`), T037 (`FR-040`, `FR-041`) | **Trace ambiguity.** These IDs belong to F-018, but they are cited bare. F-020's spec defines only FR-001 to FR-039. `check_traceability.py` passes only because the spec contains the text "F-018 FR-040" and similar. | Write them as `F-018 FR-040`, `F-018 FR-041` and `F-018 FR-044`, or drop them from the trace brackets. |
| C3 | MEDIUM | spec.md Edge cases ("A proposed person who becomes unavailable", FS-ACC-09); tasks T029, T034, T047 | **Coverage gap (edge case).** T034 and T047 build the re-check at every view and the `rejected` outcome for a mover. No test task covers this case: T029 tests PC-01 only when the proposal is stored. data-model §6 says "at a later view a stored value that now fails (a mover …)". | Add to T029, or to T046 and T047, a case where U1's proposal is stored, U1 then loses access to the person, and the person is no longer shown or accepted and is logged `rejected` at close. Take the expected values from the answer key. |
| C4 | MEDIUM | tasks T017 (Phase 3), T021 (Phase 4) | **Ordering risk (Inferred, not run).** T017 writes `captureProposals` into `pack/seeds/sys-009.json` and runs `npm run validate`. The seed schema gains `captureProposals` only in T021, which comes later. If `validate` checks the assistant seed against a schema with `additionalProperties: false`, T017 cannot go green. | Move the seed-schema part of T021 into T017, or have T017 depend on it. Otherwise T017 should record that `validate` does not check this seed against the schema. |
| C5 | MEDIUM | tasks.md L194 ("Plan documents the tasks update") | **Incomplete list.** The list names architecture §20, F-018's `capture-pack.test.ts`, and contract defects found by T001. It leaves out plan documents that other tasks edit: `contracts/ai-capture-seed.schema.json` (T021), `contracts/assistant-capture-proposal-port.md` (T025), `contracts/ai-capture-bff.openapi.yaml` (T057), `connector-specification-update.md` and `mock-specification-update.md` (T075), `nfr-verification-plan.md` (T078) and `cost-model.md` (T081). Under AGENTS.md, G3 STALE is tolerated only for files the tasks name. | Add every file to the list so the code-gate reviewer can see why G3 went stale. |
| C6 | LOW | tasks.md L16, T001; plan.md P5 row, DEC-F020-17 | **Ambiguity.** "All five machine-readable contracts", but T001 names four. `contracts/` holds four JSON or YAML files. The other two are Markdown. | Either name the fifth file or change the wording to "four". |
| C7 | LOW | spec.md Edge cases ("email deleted … before the proposal is requested"); tasks T028, T032, T067 | **Thin coverage.** `source_gone` is exercised only through T032 (one entry per outcome) and a picture in T067. No integration test checks the 200 `source_gone` reply, that no assistant call is made, and the words shown. | Add a `source_gone` case to T028. |
| C8 | LOW | plan.md Requirement-to-design map, FR-023 row | **Drift.** The plan says SM-01 to SM-04 and T-SEN-04 to T-SEN-06. test-strategy, T056 and T057 say SM-01 to SM-05 and T-SEN-04 to T-SEN-07. | Correct the plan row at the next plan revision. No effect on the build. |
| C9 | LOW | spec.md FR-002, FR-016, FR-023, Clarifications Q3 to Q5, "Assumptions and proposals" row Q3 to Q5, "Gate status" | **Terminology drift.** The spec still says "(assumed - pending review)" and "G2: not approved". The plan records Q3 to Q5 as accepted at G2, and `G2.yaml` exists. | Bring the spec wording up to date at the next spec revision. Not a behaviour change. |
| C10 | LOW | spec.md Story 9 sc. 1 (11 states); plan, tasks T066 and T067 (AIC-01 to AIC-13) | **Superset.** The plan adds AIC-12 (source gone) and AIC-13 (not a known stakeholder). These fit FR-032, but SC-009 refers to "every listed state of Story 9". | Accept as is. When SC-009 is checked, use the 13 states. |
| C11 | LOW | tasks.md Coverage table | SC-001 to SC-009 are not mapped in tasks.md. They are covered (see the coverage summary below). | Optionally add the SC rows. |
| C12 | LOW | tasks T070, T003 | T070's command `npm run test:perf` may not exist, and T003 does not add it. The task already says to record which command was used. | T003 should check for the script and record the result. |
| C13 | LOW | spec.md Edge cases ("A user who leaves"), Scope coverage FS-ACC-09 Partial; tasks T077 | The leaver case is marked Partial (F-009), but T077's list of carried items leaves it out. | Add the FS-ACC-09 leaver part to T077 with F-009 as its carrier. |

## Coverage summary

**Requirements with at least one task: 43 of 43 (100%).** FR-001 to FR-039 and NFR-001 to NFR-004 all have both a build task and a test task (tasks.md coverage table). `check_traceability.py --feature 020 --stage tasks` reports TRACEABILITY PASSED (**Observed**). Requirements without tasks: **none**.

| Requirement key | Has task? | Task IDs (test tasks first) | Notes |
|---|---|---|---|
| FR-001 to FR-008 (proposals) | Yes | T023, T026 to T033; T034 to T037 | FR-005 mover edge case: C3 |
| FR-009 to FR-014 (person approves) | Yes | T038, T040 to T043, T046; T039, T044, T045, T047 | — |
| FR-015 to FR-018 (log) | Yes | T005, T006, T031, T032, T046, T068; T008, T035, T047, T069 | WVR-F020-01 status: C1 |
| FR-019 to FR-021 (draft commitments) | Yes | T048 to T050, T053; T051, T052, T054 | — |
| FR-022, FR-023 (sentiment) | Yes | T030, T055, T056; T057, T058 | — |
| FR-024 to FR-027 (controls, faults) | Yes | T020, T022, T027, T059 to T061; T021, T025, T062 | — |
| FR-028 to FR-031 (safety) | Yes | T023, T024, T063, T064; T025, T065 | — |
| FR-032 (screen) | Yes | T038, T053, T066; T039, T054, T067 | 13 states: C10 |
| FR-033 to FR-039 (pack, key, scoring) | Yes | T011 to T014, T018; T015 to T017, T019 | Seed-schema ordering: C4 |
| NFR-001 to NFR-004 | Yes | T024, T070, T071, T073; T025, T078 | — |
| SC-001 | Yes | T026, T027 | — |
| SC-002 | Yes | T040, T042 | — |
| SC-003 | Yes | T032, T046, T049 | — |
| SC-004 | Yes | T049 | — |
| SC-005 | Yes | T055, T056 | — |
| SC-006 | Yes | T059, T060 | — |
| SC-007 | Yes | T023, T063, T064 | — |
| SC-008 | Yes | T011, T012, T013, T018 | — |
| SC-009 | Yes | T066, T067 | — |

**Unmapped tasks:** none. Every task carries trace IDs. Setup and closing tasks (T002 to T004, T074, T076 to T082) trace to FR or NFR IDs, or to carried baseline IDs.

## Constitution alignment

No CRITICAL issue. Checked against 1.6.0:

- **P5**: the contract files exist before implementation. Lint has not run yet; G3 accepted that deferral (DEC-F020-17), and T001 is the first task. Not a breach.
- **P6**: the log writer's single outcome update departs from "create-only". §5 requires a human-approved waiver with an owner, a compensating control and an expiry. WVR-F020-01 has all three and was filed by the owner (`d64ed02a`). Only its location and the tasks' wording are inconsistent (C1).
- **P10**: every behaviour task has a failing test task before it. Answer-key tests fail when they count zero cases. Doors are reached through `startSystem()`. T042 already notes the part that may pass from F-019 as a gap to record.
- **P8, P11, P19, P21**: covered, as the plan's Constitution Check says.

## Metrics

- Total requirements: 43 (39 FR, 4 NFR), plus 9 SC
- Total tasks: 87 (T001 to T082 plus T083 to T087, added in place in the tasks reviews; every id is a plain three-digit id that `check_traceability.py` reads; all 87 are traced)
- Coverage: 100% (43 of 43; SC 9 of 9)
- Ambiguity count: 1 (C6)
- Duplication count: 0
- Critical issues: 0 · High: 0 · Medium: 5 · Low: 8

## Resolved in tasks review round 1 (`review/tasks-feedback-1.md`)

Critical issues remain 0. In `tasks.md`: C1 (WVR-F020-01 recorded as filed, `d64ed02a`, now on this branch; the T-SBX-03 precondition stays open), C2 (`F-018 FR-040`, `F-018 FR-041`, `F-018 FR-044`), C3 (new T084, before T034 and T047), C4 (seed schema moved to new T083, before T017), C5 (full list of plan documents in "Dependencies and order"), C6 (four machine-readable contracts), C7 (`source_gone` case in T028), C12 (T003 checks `test:perf`) and C13 (T077 carries the FS-ACC-09 leaver part with F-009). Also from the reviewer: T019 goes green at T087, and T037 is split into T037, T085, T086 and T087. Tasks review round 2 gave the five lettered ids plain numbers (in file order: T083, T084, T085, T086, T087) and moved the green point of T084 to T044. C8 to C10 stay deferred. The counts above (87 tasks) are those of the file as it now stands; the finding rows above are the original ones.

## Next actions

- No CRITICAL or HIGH finding, so `/speckit-implement` may proceed after G4. Agent's recommendation: before approving, fix C1, C2, C4 and C5 in `tasks.md`. Each is a wording or ordering fix of a line or two. C3 adds one test case.
- C8 and C9 can wait for the next plan or spec revision.
- Suggested: edit `tasks.md` by hand (or rerun `/speckit-tasks`) for C1 to C7, C12 and C13.

Would you like me to suggest concrete remediation edits for the top 5 issues? Nothing will be applied without your approval.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/spec.md` | G2-approved, changed at plan | `a56f837ce105` |
| `specs/020-ai-capture-inbound/plan.md` | G3-approved | `52dc3b520f06` |
| `specs/020-ai-capture-inbound/tasks.md` | for G4 | `5f3318c572d0` |
| `specs/020-ai-capture-inbound/test-strategy.md` | G3-approved | `89885e0acc25` |
| `specs/020-ai-capture-inbound/data-model.md` | G3-approved | `c897e16b2084` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/approvals/020-ai-capture-inbound/G3.yaml` | 2026-12-10 | `fd3c9fa22459` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
