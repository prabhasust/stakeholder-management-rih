# Specification Analysis Report — F-018 Capture

**Ready for review.**

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`; none was changed). Run 2026-12-08 by the agent in role
B07. G3 check: `python3 governance/scripts/check_gate.py --feature 018 --gate G3` → GATE CHECK PASSED (**Observed**).
Traceability: `python3 governance/scripts/check_traceability.py --feature 018 --stage tasks` → TRACEABILITY PASSED;
requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none (**Observed**).
Every `TS-nn` named in `tasks.md` (TS-01 to TS-49) exists in `test-strategy.md` (**Observed**).

Critical Issues Count: 0

## Findings

Severity follows `prompts/analyze-report.md`: CRITICAL = violates the constitution, a requirement has no task, or tasks
contradict the plan.

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| H1 | HIGH | spec.md FR-001, FR-039, Story 1 sc. 11, scope table row FS-CAP-01 ("Covered"); plan.md DEC-F018-13; tasks.md header table, T063, "Held for open decisions" | **No task builds the Outlook add-in** (FR-039), so the Outlook route of FR-001 ("in one action from Outlook") is not delivered; T063 asserts the *absence* of any add-in file. Counted HIGH, not CRITICAL, because the tasks follow the plan's G3-approved interim (DEC-F018-13 open, "Interim: no add-in" in G3.yaml), the requirement has a test task (T063), and the follow-on is held in the "Held for open decisions" table. **Inferred**: a strictly literal reading of "a requirement has no task" would make this CRITICAL; the approver should decide which reading applies. The spec's scope table still says FS-CAP-01 "Covered". | Approver confirms at G4 that the interim is accepted. T081's release notes name FR-001 (Outlook route), FR-039 and Story 1 sc. 11 as not delivered, citing DEC-F018-13. Record a spec-edit item (like OI-F018-01) to mark FS-CAP-01 as Partial at the next spec edit. |
| H2 | HIGH | spec.md FR-038, Story 1 sc. 8 to 10; plan.md DEC-F018-05, data-model §3.1; tasks.md T023, T026 | **A meeting saved by hand is not delivered in the shipped state**: with DEC-F018-05 open and matching not switched on, every hand save answers 409 `meeting_save_not_available`. T026 builds the opted-in path, which can run only in tests with the switch on. Consistent with plan and G3; the P1 story is partly unmet. | As H1: accept at G4 or not; T081 names FR-038 and Story 1 sc. 8 to 10 with DEC-F018-05. |
| H3 | HIGH | spec.md Story 2 (P1), FR-006 to FR-009, FR-012, SC-002, SC-004, scope row FS-CAP-02 ("Covered"); plan.md DEC-F018-27 interim C; tasks.md T010, T011, T028 to T037 | **Calendar matching, a P1 story, is built and tested but ships off** (`CALENDAR_MATCHING_SWITCHED_ON = false`). SC-002 and SC-004 are proved only with the test switch. Tasks state this ("Delivered only behind the switch"). FS-CAP-02 is "Covered" in the spec but not met at the shipped default. | Accept at G4 or not. T081 names FR-006 to FR-009, FR-012, SC-002 and SC-004 as "built, not switched on" with DEC-F018-27. |
| H4 | HIGH | constitution 1.3.0 P7 kept-reply rule; tasks.md T012, T022, T039; test-strategy TS-04, TS-21 | **No task or test names the kept-reply rule for the capture write doors.** TS-21 checks "same Idempotency-Key → same reply", but no test checks that a repeat is decided again against the *current* access (a repeat after the user loses the capture right or a scope is refused and logged; a kept reply never goes to another caller). Neither plan nor contracts say capture reuses F-014's `once()` (grep found no mention, **Observed**). Not counted CRITICAL: nothing in the tasks contradicts the rule; it is unproved. | Add to T012 (door frame) or T039 a case per write door (save, notes, confirm, dismiss, opt-in change, matching run, retry): repeat after access loss → refused and logged; same key from another user → no kept reply. Name the reused helper in `implementation-notes.md`. |
| M1 | MEDIUM | spec.md FR-041, Story 3 sc. 17; data-model.md §3 (opt-in rows `hub-wide`, `general`, DEC-F018-27 **Proposal**); tasks.md T007, T020 | **Opt-in row labels depart from FR-041 while the security lead's decision is open.** T007 builds the `calendar-opt-in` schema and T020 seeds opt-in rows, but neither says which label applies. The data model (G3-approved) gives `hub-wide`/`general`, which the plan itself says departs from FR-041 for this table. The switch stops the product reading them, but the seeded rows exist in the shipped store. | Approver decides at G4: either T007/T020 use the data-model labels (switch-protected, rows unread) and the G4 record says so, or the seeded rows carry §8 labels until DEC-F018-27 is decided. T005 asserts whichever is chosen. |
| M2 | MEDIUM | G3.yaml binding ("Spectral must then show 0 errors"); tasks.md T002, Dependencies | T002 lets the build carry on once T001 passes if Spectral is refused permission, leaving the box unticked. The G3 binding is then not met during implement. | Keep T002 as written, but treat a recorded 0-error Spectral run as a precondition of the G5 pack; the coordinator runs it early. |
| M3 | MEDIUM | spec.md FR-044, Story 1 sc. 13; tasks.md T021, T047, T049 | "Add person" through F-014's form, offered by role, is tested in T047, but no build task names it. T049 (review screen) lists the people grid only. T021 says the assertion "goes green at T047", which is a test task. | Read T049 as including the "Add person" action and its role check; the implementer records this in `implementation-notes.md`. |
| M4 | MEDIUM | tasks.md T081; spec.md FR-023 (IT-06 not met), FR-020 ("Add me" not met, OI-07), FR-016 (FS-INT-05 Partial) | T081 lists the out-of-scope IDs and their carriers, but describes the interim items only generically ("each thing not delivered with its decision"). Items that are easy to miss: IT-06 with a seeded restricted letter, "Add me" (FS 8.2 step 5, IT-09), and "View source" for meetings. | T081's check also verifies H1 to H3's IDs and these three appear in the release notes with their decision. |
| M5 | MEDIUM | spec.md FR-025 ("limit … at least 500 words"); plan.md DEC-F018-04 (4,000 characters); tasks.md T019, T060 | A 4,000-character limit holds 500 words only if the average word plus space is ≤ 8 characters. T019 seeds one 500-word note "within 4,000 characters", which proves one example, not the limit. **Inferred**: plain prose fits; notes dense with long titles and agency names may not. | TS-27 adds a 500-word note near the upper bound (≥ 3,900 characters), or the product owner accepts the limit as a Proposal at G4. |
| L1 | LOW | tasks.md "Implementation strategy" step 1; Dependencies ("T048 needs T036") | Strategy says Phases 1 to 4, then US3. But T048 needs T036 (client, messages, types), which is in Phase 5 (US2). | Do T036 before US3. |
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
| FR-004, FR-005, FR-011, FR-044 | Yes | T024, T027; T021, T047 | "Add person" build not named (M3) |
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
| FR-027 | Yes | T068, T069; T067 | |
| FR-028 | Yes | T017, T078; T016 | |
| FR-029, FR-030 | Yes | T049, T056, T072; T054, T070, T071 | |
| FR-031, FR-032 | Yes | T036, T049, T073, T074; T047, T073, T074 | |
| FR-033 | Yes | T002, T014, T079; T001, T004, T006, T012, T070, T071, T078 | Spectral gate (M2) |
| FR-034 to FR-037 | Yes | T019, T020; T001, T018 | |
| FR-040, FR-041 | Yes | T007, T008, T014; T005, T012, T029 | Opt-in labels (M1) |
| FR-043, FR-045 | Yes | T015, T025, T027, T045, T058, T068; T013, T076 | |
| NFR-001 to NFR-003 | Yes | T075, T077, T080, T082 | Quick speed checks only (WVR-PERF-01) |
| SC-001 to SC-013 | Yes | via TS rows (plan "Requirement-to-design map") | SC-002, SC-004 proved with the test switch only (H3) |

**Requirements with tasks**: 61 of 61 (FR-039 by a test task only). **Requirements without tasks**: none.

## Constitution alignment

No CRITICAL conflict found. The plan's Constitution Check maps P1 to P21 (1.5.0); spot checks against the tasks:
P5 (T001 first; Spectral binding, M2), P10 (failing test before each build task; served-when-started via T012, T078), P21
(T074), P6 and P7 owner-only and fail-closed (T005, T013, T016). One rule unproved: P7 kept-reply (H4).

## Unmapped tasks

None (traceability script).

## Metrics

- Total requirements: 61 (45 FR, 3 NFR, 13 SC)
- Total tasks: 82 (T001 to T082)
- Coverage: 100% (requirements with ≥ 1 task)
- Ambiguity count: 2 (M5, L2)
- Duplication count: 0
- Critical Issues Count: 0
- High: 4; Medium: 5; Low: 5

## Next actions

- No CRITICAL finding, so `/speckit-implement` may follow G4 approval.
- Before or at G4, the approver decides: accept the interims behind H1 to H3 as shipped scope; choose M1's opt-in label;
  confirm H4 is added to T012 or T039 (a task-list edit by a person, since `tasks.md` is only ticked during implement).
- Suggested edits are in the remediation list of the G4 pack; none has been applied.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md` | G3-approved | `5b47c4b0a002` |
| `specs/018-capture/tasks.md` | Draft for G4 | `281466b5b389` |
| `specs/018-capture/data-model.md` | G3-approved | `446f61370f83` |
| `specs/018-capture/test-strategy.md` | G3 pack revision 3 | `85775af11bcb` |
| `specs/018-capture/traceability.md` | Tasks stage | `01058f7f6b41` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/approvals/018-capture/G3.yaml` | 2026-12-08 | `8ed97c54ddbb` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
