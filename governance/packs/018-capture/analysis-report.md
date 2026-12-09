# Specification Analysis Report — F-018 Capture

**Ready for review.**

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`; none was changed). Run 2026-12-08 by the agent in role
B07. G3 check: `python3 governance/scripts/check_gate.py --feature 018 --gate G3` → GATE CHECK PASSED (**Observed**).
Traceability: `python3 governance/scripts/check_traceability.py --feature 018 --stage tasks` → TRACEABILITY PASSED;
requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none (**Observed**).
Every `TS-nn` named in `tasks.md` (TS-01 to TS-49) exists in `test-strategy.md` (**Observed**).

**Re-checked 2026-12-08 after tasks gate feedback 1** (`review/tasks-feedback-1.md`), which changed `tasks.md`:
traceability run again, PASSED (**Observed**). H4, M2, M3, M4 and L1 are resolved in `tasks.md`; M1 is narrowed. No plan,
contract or spec file changed.

Critical Issues Count: 0

## Findings

Severity follows `prompts/analyze-report.md`: CRITICAL = violates the constitution, a requirement has no task, or tasks
contradict the plan.

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| H1 | HIGH | spec.md FR-001, FR-039, Story 1 sc. 11, scope table row FS-CAP-01 ("Covered"); plan.md DEC-F018-13; tasks.md header table, T063, "Held for open decisions" | **No task builds the Outlook add-in** (FR-039), so the Outlook route of FR-001 ("in one action from Outlook") is not delivered; T063 asserts the *absence* of any add-in file. Counted HIGH, not CRITICAL, because the tasks follow the plan's G3-approved interim (DEC-F018-13 open, "Interim: no add-in" in G3.yaml), the requirement has a test task (T063), and the follow-on is held in the "Held for open decisions" table. **Inferred**: a strictly literal reading of "a requirement has no task" would make this CRITICAL; the approver should decide which reading applies. The spec's scope table still says FS-CAP-01 "Covered". | Approver confirms at G4 that the interim is accepted. T081's release notes name FR-001 (Outlook route), FR-039 and Story 1 sc. 11 as not delivered, citing DEC-F018-13. Record a spec-edit item (like OI-F018-01) to mark FS-CAP-01 as Partial at the next spec edit. |
| H2 | HIGH | spec.md FR-038, Story 1 sc. 8 to 10; plan.md DEC-F018-05, data-model §3.1; tasks.md T023, T026 | **A meeting saved by hand is not delivered in the shipped state**: with DEC-F018-05 open and matching not switched on, every hand save answers 409 `meeting_save_not_available`. T026 builds the opted-in path, which can run only in tests with the switch on. Consistent with plan and G3; the P1 story is partly unmet. | As H1: accept at G4 or not; T081 names FR-038 and Story 1 sc. 8 to 10 with DEC-F018-05. |
| H3 | HIGH | spec.md Story 2 (P1), FR-006 to FR-009, FR-012, SC-002, SC-004, scope row FS-CAP-02 ("Covered"); plan.md DEC-F018-27 interim C; tasks.md T010, T011, T028 to T037 | **Calendar matching, a P1 story, is built and tested but ships off** (`CALENDAR_MATCHING_SWITCHED_ON = false`). SC-002 and SC-004 are proved only with the test switch. Tasks state this ("Delivered only behind the switch"). FS-CAP-02 is "Covered" in the spec but not met at the shipped default. | Accept at G4 or not. T081 names FR-006 to FR-009, FR-012, SC-002 and SC-004 as "built, not switched on" with DEC-F018-27. |
| H4 | Resolved (was HIGH) | constitution P7 kept-reply rule; tasks.md rules, T022, T028, T038, T039, T060; build T014, T025, T032, T045, T046, T061 | The five doors that take an Idempotency-Key (save, notes, confirm, dismiss, calendar matching change) each have a test: a repeat after the user loses the right is refused and logged, and the same key from another user gets no kept reply. Each door decides access before `once()` (the description at the top of `capture-bff.openapi.yaml` names `once()`). `runCalendarMatching` and `retryWaitingAttachments` take no key and keep no reply. | None. |
| M1 | MEDIUM | spec.md FR-041, Story 3 sc. 17; data-model.md §3 (opt-in rows `hub-wide`, `general`, DEC-F018-27 **Proposal**); tasks.md T007, T020 | **Opt-in row labels depart from FR-041 while the security lead's decision is open.** The G3-approved `data-model.md` §3 and TS-25 fix them at `hub-wide` and `general`, and T005 writes TS-25; the plan says this departs from FR-041 for this one table. The switch stops the product reading them; the seeded rows exist in the shipped store. | Nothing to decide in the task list. DEC-F018-27 stays with the security lead. |
| M2 | Resolved (was MEDIUM) | G3.yaml binding ("Spectral must then show 0 errors"); tasks.md T002, T082 | T002 lets the build carry on if Spectral is refused permission; T082 now makes a recorded 0-error run a condition of the G5 pack. | The coordinator runs Spectral early. |
| M3 | Resolved (was MEDIUM) | spec.md FR-044, Story 1 sc. 13; tasks.md T047, T049 | T049 now builds "Add person" with its role check; T047 tests it. | None. |
| M4 | Resolved (was MEDIUM) | tasks.md T081 | T081's check now names FR-001, FR-038, FR-039, FR-006 to FR-009, FR-012, SC-002, SC-004, IT-06, "Add me" and meeting "View source", each with its decision. | None. |
| M5 | MEDIUM | spec.md FR-025 ("limit … at least 500 words"); plan.md DEC-F018-04 (4,000 characters); tasks.md T019, T060 | A 4,000-character limit holds 500 words only if the average word plus space is ≤ 8 characters. T019 seeds one 500-word note "within 4,000 characters", which proves one example, not the limit. **Inferred**: plain prose fits; notes dense with long titles and agency names may not. | TS-27 adds a 500-word note near the upper bound (≥ 3,900 characters), or the product owner accepts the limit as a Proposal at G4. |
| L1 | Resolved (was LOW) | tasks.md "Implementation strategy" step 1 | The strategy now does T035 and T036 before US3. | None. |
| L2 | LOW | spec.md FR-041 ("highest level the user is cleared for in every one"); plan.md Access design, DEC-F018-12, tasks.md T005 ("lowest clearance") | Same rule in two wordings. **Inferred** equivalent. | Name code and tests in the spec's words. |
| L3 | LOW | tasks.md Phase 3 goal, T020 ("pack 2.13.0"); T001, DEC-F018-09 (next minor of the base) | Version is hard-coded where T001 may find the base has moved. | Read "2.13.0" as "the version T001 recorded". |
| L4 | LOW | plan.md Summary item 8, Commands (`package:outlook-add-in`), Project structure (`apps/outlook-add-in/`); tasks.md T081 check | The plan still describes the add-in as built; under the interim the script does not exist. If the run book copies the plan's command table, T081's "every command exists in `package.json`" check fails. | Run book lists only commands that exist; T079 notes the plan's add-in rows as interim. |
| L5 | LOW | test-strategy.md TS-49 (still 60, 60, 60, 60, 55 through the door); tasks.md T003 | Known: T003 updates it and the G3 STALE report it causes is expected (AGENTS.md). | None beyond T003; listed so the code gate re-approves it. |

No duplication finding: near-duplicate wording (for example the "one item" rule in FR-003 and FR-012) is split by
source (email versus meeting) and is not conflicting.

## Coverage summary

All 61 requirement keys (FR-001 to FR-045, NFR-001 to NFR-003, SC-001 to SC-013) have at least one task.

| Requirement key | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 to FR-003 | Yes | T025; T022 | Backend save door only; Outlook route not delivered (H1) |
| FR-004, FR-005, FR-011, FR-044 | Yes | T024, T027, T049; T021, T047 | |
| FR-006, FR-007 | Yes | T011, T032, T033, T037, T042; T010, T028, T029, T035 | Built, shipped off (H3) |
| FR-008, FR-009, FR-012 | Yes | T032 to T034, T036; T028, T030, T031, T035 | Built, shipped off (H3) |
| FR-010, FR-038 | Yes | T009, T026, T033; T006, T023, T030 | FR-038 interim (H2) |
| FR-013 to FR-015 | Yes | T041, T042, T048, T049; T038, T047 | |
| FR-016 to FR-018 | Yes | T043 to T046; T038 to T040 | |
| FR-019, FR-020 | Yes | T007, T009, T024, T051; T004, T006, T021, T050 | |
| FR-021 to FR-024 | Yes | T024, T042, T044, T055, T056, T058, T059; T021, T040, T052 to T054, T057 | |
| FR-025, FR-042 | Yes | T008, T061, T062; T005, T060 | Limit wording (M5) |
| FR-026 | Yes | T064 to T066; T063 | |
| FR-039 | Test only | —; T063 (asserts no add-in) | Interim DEC-F018-13 (H1) |
| FR-027 | Yes | T045, T051, T068, T069; T039, T050, T067 | |
| FR-028 | Yes | T017, T078; T016 | |
| FR-029, FR-030 | Yes | T049, T056, T072; T054, T070, T071 | |
| FR-031, FR-032 | Yes | T036, T049, T073, T074; T047, T073, T074 | |
| FR-033 | Yes | T002, T014, T079; T001, T004, T006, T012, T070, T071, T078 | |
| FR-034 to FR-037 | Yes | T019, T020; T001, T018 | |
| FR-040, FR-041 | Yes | T007, T008, T014; T005, T012, T029 | Opt-in labels (M1) |
| FR-043, FR-045 | Yes | T015, T025, T027, T045, T058, T068; T013, T076 | |
| NFR-001 to NFR-003 | Yes | T075, T077, T080, T082 | Quick speed checks only (WVR-PERF-01) |
| SC-001 to SC-013 | Yes | via TS rows (plan "Requirement-to-design map") | SC-002, SC-004 proved with the test switch only (H3) |

**Requirements with tasks**: 61 of 61 (FR-039 by a test task only). **Requirements without tasks**: none.

## Constitution alignment

No CRITICAL conflict found. The plan's Constitution Check maps P1 to P21 (1.5.0); spot checks against the tasks:
P5 (T001 first; Spectral binding, M2), P10 (failing test before each build task; served-when-started via T012, T078), P21
(T074), P6 and P7 owner-only and fail-closed (T005, T013, T016), P7 kept-reply (T022, T028, T038, T039, T060).

## Unmapped tasks

None (traceability script).

## Metrics

- Total requirements: 61 (45 FR, 3 NFR, 13 SC)
- Total tasks: 82 (T001 to T082)
- Coverage: 100% (requirements with ≥ 1 task)
- Ambiguity count: 2 (M5, L2)
- Duplication count: 0
- Open findings: High 3 (H1 to H3); Medium 2 (M1, M5); Low 4 (L2 to L5). Resolved: H4, M2, M3, M4, L1

## Next actions

- No CRITICAL finding, so `/speckit-implement` may follow G4 approval.
- At G4 the approver decides whether to accept the interims behind H1 to H3 as shipped scope, and whether the 4,000
  character note limit (M5) stands.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md` | G3-approved | `5b47c4b0a002` |
| `specs/018-capture/tasks.md` | Draft for G4, after tasks feedback 1 | `85b22e059c35` |
| `specs/018-capture/data-model.md` | G3-approved | `446f61370f83` |
| `specs/018-capture/test-strategy.md` | G3 pack revision 3 | `85775af11bcb` |
| `specs/018-capture/traceability.md` | Tasks stage | `fc3919d1ba37` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/approvals/018-capture/G3.yaml` | 2026-12-08 | `8ed97c54ddbb` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
