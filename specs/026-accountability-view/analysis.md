Ready for review

# Specification analysis report — F-026 Accountability view

Stage: analyze. Date 10 Dec 2026. Role B07. Read-only for `spec.md`, `plan.md` and `tasks.md`: none of them was changed.

- G3 check: `python3 governance/scripts/check_gate.py --feature 026 --gate G3` → `GATE CHECK PASSED` (WVR-001 note) (**Observed**).
- Traceability: `python3 governance/scripts/check_traceability.py --feature 026 --stage tasks` → `TRACEABILITY PASSED`; requirements without tasks: none; tasks without trace IDs: none (**Observed**). The tool checks that each ID is on a task line, not that the task builds or proves it. See I1.
- Artifact hashes match the values in `tasks.md` "Sources used" and the G3 record (**Observed**): spec `8278dd7878a7`, plan `8f7770d55c60`, data-model `2385ea68b154`, test-strategy `cf6a940c745b`, contracts `fd4559ac33a2` / `c51c333f2a29` / `f89a85f9f116`.
- `.specify/extensions.yml`: no `before_analyze` or `after_analyze` hook ran.

Severity rule (`prompts/analyze-report.md`): CRITICAL means the change violates the constitution, a requirement has no task, or the tasks contradict the plan.

Critical Issues Count: 0

**Revision after G4 feedback 1 (10 Dec 2026).** `tasks.md` was changed in place; the critical count is still 0 (it was re-read, not re-run through the scripts). C1 to C3, C5, C6, I1 and A1 are now answered in `tasks.md`: T028 and T007 (three refused roles), T020 (hidden direct read pair), T044 and T008 (paired totals in `views`), T001 and new T063 (reply validator, undeclared properties refused), T030 (reading-level check), requirement ids of other features tagged with their feature, and T008 and T051 (`logged` defined per R-11). T020 and T026 now agree that T020 is green at T026. T030 and T029 carry the two browser specs of TS-14 and TS-22. T059 reports a threat with no run test as `not run`. C4, C7, C8 and I2 to I5 and the LOW findings are unchanged.

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | MEDIUM | `spec.md` FR-011, Story 1 sc. 7, SC-006; `tasks.md` T028; `data-model.md` testers | FR-011 and Story 1 sc. 7 refuse three roles: hub administrator, compliance reviewer and UST support administrator. T028 tests only `admin`. A `compliance_reviewer` user exists in the seed. No seeded UST support administrator was found (**Observed**, text search of `data/synthetic`). SC-006 ("0 users without a role…") is therefore proved for one of three roles. | In T028, also run the compliance reviewer from the seed. For the UST support administrator, either have T007 add the user under FR-018 item 9 ("adds a seeded user only where one is missing") or record the gap in `implementation-notes.md` for G5. |
| C2 | MEDIUM | `spec.md` FR-010, Story 4 sc. 2; `tasks.md` T020, "Answer-key minimum" (`refusals`: hidden direct read) | The answer-key minimum requires a "hidden direct read" refusal on every route. FR-010 requires that a request for a hidden item gets the same answer as one for an item that does not exist. T020 sends only POST, PUT, PATCH and DELETE to `/api/v1/accountability/{caseId}`. No task sends GET to that path with a hidden id (for example `ACV-CANARY` as `engagerGeneral`) and compares the answer with GET for a random id. | Add this GET pair to T020 or T018, and take the expected result from `refusals`. |
| C3 | MEDIUM | G3 record notes ("Carried to tasks", point 1); `contracts/accountability-answer-key.schema.json`; `tasks.md` T005, T008, T044 | The G3 decision asked tasks to "give the answer key a field for the paired column total check". The schema has no such field (**Observed**). T008 does not add one. T044 compares two live replies instead of comparing them with the key. That meets the intent in part, but the expected value does not come from the answer key, which P10 requires for seeded-record tests. | Either have T008 record the per-column paired totals in an existing `views` entry (no schema change), or let the G4 approver accept T044's live comparison. Changing the schema would make G3 stale. |
| C4 | MEDIUM | `spec.md` Story 1 sc. 10, NFR-001, SC-007; `tasks.md` T057; `plan.md` P12, WVR-PERF-01 | The 95% measure of SC-007 is not run in this feature. T057 runs a few quick loads and reports the 95% measure as `not run`. WVR-PERF-01 (approved 9 Dec 2026, on file) covers this. | No task change. The G4 and G5 approvers should know that SC-007 stays open until the end-to-end pass. |
| C5 | MEDIUM | `test-strategy.md` TS-01 ("every reply of TS-02 to TS-15 validates against its schema, undeclared properties refused"); `tasks.md` T001 | T001 checks only that the contract parses, the RDC rules and the response codes. No task validates the doors' real replies against the contract schemas, so the TS-01 pass condition is only partly tasked. | Have T001's test also expose a reply validator. Then T027, T038, T044 and T042 validate each reply with it, or T048 runs it over the replies of TS-02 to TS-15. |
| C6 | MEDIUM | `spec.md` NFR-002 ("plain English at about a Year 8 reading level"), FR-016 | No task checks the reading level of the UI-07 words. T030 and T033 check only that the words match the contract. | Add a reading-level check of `accountability-messages.ts` to T030, or record it as a review-only check at G5. |
| I1 | MEDIUM | `tasks.md` T018, T025 (FR-027), T029, T034 (FR-023), T030, T045 (FR-030), T031 (FR-035), T035 (FR-031), T039 (FR-029), T044, T045 (FR-021), T049 (FR-032), T055 (FR-051) | These trace tags are other features' requirement IDs (F-006, F-021, F-050, F-051) written without the feature prefix. The F-026 spec has only FR-001 to FR-020. `check_traceability.py` lists FR-021 to FR-051 as F-026 requirements (**Observed**). A commit message `T### [FR-030] …` would cite a requirement F-026 does not have. This weakens P1. | Write them as `F-021 FR-023`, `F-050 FR-030` and so on, or drop them from the tags. The tasks author can make this edit before G4 approval, since `tasks.md` is not yet approved. |
| A1 | MEDIUM | `spec.md` FR-012, SC-005; `tasks.md` T051; `research.md` R-11 note; `data-model.md` `logged`; G3 record ("carried to the code gate") | T051 expects "one entry for each restricted item the view returned". R-11 and the G3 note say that every restricted row read is logged, including rows not on the page shown (up to 1,000 per table). "Returned" can mean returned by the store or by the door. An exact-match test written to the narrower meaning fails against the planned behaviour, and one written to the wider meaning goes past the spec's "read through the view". | T051 and T008 should define `logged` as every restricted row read by the store for that request, per R-11. The privacy question stays with the code gate, as G3 recorded. |
| C7 | LOW | `spec.md` FR-017 ("same contract-test result in simulated and sandbox mode"); `tasks.md` T011, T060 | The sandbox half is a person's run. T060 writes the hand-off note only. | None. This is as AGENTS.md requires. |
| C8 | LOW | G3 record notes ("Carried to tasks", point 3) | No task gives "plain wording for the status and column sentence in the contract". T001 fixes contract defects only. | Fold the wording into T001's "a defect found is fixed in `contracts/`", or carry it to G5. A contract edit makes G3 stale for that file. |
| I2 | LOW | `spec.md` A-01 (260 issues, 176 commitments, 118 risks, 1,540 links); `plan.md` Technical Context and Sources (132, 98, 59, 770) | The spec gives row counts from text search, and the plan gives distinct items. The plan figures are the ones the tasks use (T002, T004). | None for the build. A person may align the spec wording later. |
| I3 | LOW | `spec.md` FR-002 ("a risk is open when its status is Open"); `plan.md` ADR-F026-02 ("risks are open unless `closed`") | Risk `status` is free text of at most 50 characters (**Observed** `risk.schema.json`). A risk with any other stored word would be open by the plan's rule and neither open nor closed by the spec's. The two agree only while F-023 stores just Open and Closed. | T012 could add one case confirming that F-023's rule holds. Otherwise no action. |
| I4 | LOW | `spec.md` FR-007, Story 3 sc. 1 ("Done commitments are in Closed"); `plan.md` DEC-F026-01 | Under the default view the Closed column is empty, with "Include closed items". This was decided at G3. The spec text still reads as if Closed is always filled. T044 tests the decided rule. | None for the build. The spec wording is a person's to adjust. |
| I5 | LOW | `tasks.md` T023; `test-strategy.md` | T023 adds a test with no TS row and says so. The test strategy is not updated. | Record it in `implementation-notes.md`, as T023 already states. |
| D1 | LOW | `spec.md` FR-004, FR-014 | Both FRs say that owner group headings hold no number. The overlap is consistent. | None. |
| U1 | LOW | `spec.md` Terms used; `plan.md` OI-F026-05 | The terms accountability item, owner group, due soon and others are proposed and not yet in the approved glossary. | Already in the G7 batch (OI-F026-05). |

## Coverage summary

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T023, T025, T027, T029, T032, T034, T036 | |
| FR-002 | Yes | T012, T013, T027, T032 | I3 |
| FR-003 | Yes | T012, T013, T029 | |
| FR-004 | Yes | T014, T015, T027, T030, T031, T035 | |
| FR-005 | Yes | T038, T040, T041, T042, T043 | |
| FR-006 | Yes | T018, T039, T040, T041, T042 | |
| FR-007 | Yes | T012, T013, T044, T045, T047–T050 | I4 |
| FR-008 | Yes | T020, T026, T029, T034, T045, T049 | |
| FR-009 | Yes | T044, T047, T048, T050 | |
| FR-010 | Yes | T017, T018, T021, T024, T025, T039, T053, T054 | C2 |
| FR-011 | Yes | T016, T026, T028, T037 | C1 |
| FR-012 | Yes | T018, T025, T051, T052 | A1 |
| FR-013 | Yes | T029, T033, T034, T049, T052, T055, T056 | |
| FR-014 | Yes | T014, T015, T027, T030, T044, T045 | |
| FR-015 | Yes | T018, T030, T036 | |
| FR-016 | Yes | T019, T023, T030, T033, T036 | C6 |
| FR-017 | Yes | T001, T003, T011, T016, T017, T019, T026, T054, T058, T060, T063 | C7 |
| FR-018 | Yes | T004, T006, T007, T009, T010 | |
| FR-019 | Yes | T005, T008, T010 | C3 |
| FR-020 | Yes | T004, T006, T009, T010 | |
| NFR-001 | Yes | T003, T022, T057 | C4 |
| NFR-002 | Yes | T030, T046, T055, T056 | C6 |
| NFR-003 | Yes | T002, T010, T058 | |
| SC-001 | Yes | T027 | |
| SC-002 | Yes | T038, T039 | |
| SC-003 | Yes | T044 | |
| SC-004 | Yes | T020, T029, T045 | |
| SC-005 | Yes | T018, T051, T053 | A1, C2 |
| SC-006 | Yes | T028 | C1 |
| SC-007 | Yes (quick check) | T057 | C4: 95% measure under WVR-PERF-01 |
| SC-008 | Yes | T004, T005 | |
| SC-009 | Yes | T011, T016, T019 | |
| SC-010 | Yes | T055, T056 | |

Requirements without a task: **none**.

## Constitution alignment

No CRITICAL constitution issue.
- P5: the contract test comes first (T001).
- P10: tests come first and every expected result comes from the answer key, with a zero-count failure. C3 is a partial exception.
- P12: covered by WVR-PERF-01, which is on file.
- P13: T046.
- P18: no mock change, and the sandbox run is a person's.
- P21: T056 takes pictures and compares them with the design reference.
- No task writes a human-owned file.

## Unmapped tasks

None. Every task carries at least one F-026 trace ID. T002, T003, T061 and T062 are setup or closing tasks, and their trace IDs are valid.

## Metrics

- Total requirements: 33 (FR 20, NFR 3, SC 10)
- Total tasks: 62
- Coverage: 100% (33 of 33 requirements have at least one task)
- Ambiguity count: 1 (A1)
- Duplication count: 1 (D1, harmless)
- Findings: 0 CRITICAL, 0 HIGH, 8 MEDIUM, 8 LOW
- Critical Issues Count: 0

## Next actions

- No CRITICAL issue, so G4 may be approved.
- Before approval, the tasks author may apply I1 (prefixed trace IDs), C1, C2 and A1 to `tasks.md`; these are small edits.
- A person can accept C3 and C5 as they stand, or fold them into T008 and T001.
- C4, C7 and U1 need no task change; the G5 approver should know them.
- The LOW spec-wording items (I2, I4) are a person's to correct. This stage changes no approved artifact.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `specs/026-accountability-view/plan.md` | G3-approved | `8f7770d55c60` |
| `specs/026-accountability-view/tasks.md` | for G4 | `dbdcb60bd440` |
| `specs/026-accountability-view/data-model.md` | G3-approved | `2385ea68b154` |
| `specs/026-accountability-view/test-strategy.md` | on this branch | `cf6a940c745b` |
| `specs/026-accountability-view/research.md` | G3-approved | `25bc510b86ee` |
| `specs/026-accountability-view/contracts/accountability-bff.openapi.yaml` | G3-approved | `fd4559ac33a2` |
| `specs/026-accountability-view/contracts/accountability-answer-key.schema.json` | G3-approved | `c51c333f2a29` |
| `specs/026-accountability-view/contracts/accountability-screens-ui.md` | G3-approved | `f89a85f9f116` |
| `governance/approvals/026-accountability-view/G3.yaml` | 10 Dec 2026 | read, not hashed |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
