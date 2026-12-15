# Specification Analysis Report — F-037 Public Feeds and Consultation Portal Connectors

**Ready for review.** Revised 2026-12-08 after tasks gate feedback 1 (`review/tasks-feedback-1.md`), on branch `sdd/F-037`. No high finding is open. The author of the revised tasks re-checked this report, so it is not an independent review.

Critical Issues Count: 0

## Artefacts analysed

| Path | SHA-256 (12) |
|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` (G2) | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` (G3) | `148f16e53279` |
| `specs/037-public-feeds-and-consultation/tasks.md` | `7ab0175d40f5` |
| `specs/037-public-feeds-and-consultation/test-strategy.md` | `c5a5d1c4bbad` |
| `specs/037-public-feeds-and-consultation/data-model.md` (G3) | `341d7dc240bc` |
| `.specify/memory/constitution.md` (1.5.0) | `78ee5719561f` |

## Open findings

| ID | Category | Severity | Location | Summary | Handling |
|---|---|---|---|---|---|
| I1 | Inconsistency (version) | MEDIUM | `plan.md`; `data-model.md` §2; `quickstart.md` §1 | The approved plan documents say pack 2.11.0. **Observed**: the base already holds 2.11.0 (F-051), so DEC-F037-10's rule gives 2.12.0 or later. | T002 and T015 follow the rule. T073 corrects the text; a person re-approves at G5. |
| I2 | Inconsistency (review ids) | MEDIUM | `plan.md` DEC-F037-11; `quickstart.md` §1 | The plan names review records `GEN-017` and `GEN-009-R7`; F-051 has used both. | H1 uses the ids of the generation log. T073 corrects the text. |
| I3 | Inconsistency (counts) | MEDIUM | `data-model.md` §4 vs §2 and CR-F037-03 | "Five" engine items; four are named. | T013 builds four. T073 corrects the text. |
| D1 | Scope (files outside the change requests) | MEDIUM | T027 (`local-start-simulation-failure.test.ts`); T015 (`tests/helpers/pack-version.ts`) | Two mechanical edits to files of merged features are not in the plan's CR table: one port list and `BASE_PACK_VERSION`. | Accept as part of CR-F037-04 and CR-F037-05 at G4. |
| H1 | Human dependency | MEDIUM | `tasks.md` "Human actions" H1 | Every task that starts the whole system waits for the person-written review records: T024, T025, T027, T058, T059, T063 to T066, T074. | Write H1 straight after T016. Phases 5 to 10 can run meanwhile. |
| C1 | Constitution version | MEDIUM | `plan.md` Constitution Check (made against 1.4.0) | 1.5.0 adds P21 (screens). F-037 adds no screen, so nothing is breached, but there is no P21 row. | T073 adds the row. |
| T2 | P10 (checks of what is already built) | LOW | T067, T068; the connector reads added to T-OFF-01 by T043 and T046; the non-JSON and 1 MiB cases of T048 | These assert rules or behaviour that already hold when written. | The task rules require the implementer to say so rather than claim a failure. |
| R1 | Registers (glossary) | LOW | `spec.md` P-04 | Five feed terms are not in `glossary.yaml`. | Due before F-044 specify. No action for G4. |
| R2 | Contracts lint | LOW | `G3.yaml` notes | Two `info-contact` warnings, accepted at G3. | No task edits a contract. |

Counts: high 0, medium 6, low 3.

## Closed by this revision

| ID | Was | What changed |
|---|---|---|
| B1 (missed by the first analysis) | `tests/integration/local-start-simulation.test.ts` expects a `mock-SYS-…` part for `sys-013` and `sys-023`, so T027 would break it, and no document named it | T027 and `test-strategy.md` "Existing tests this feature changes" name it: two table rows only, every other assertion unchanged. Accepted under CR-F037-04 by tasks feedback 1 |
| G1 (high) | OI-04 had to be answered before G4 (`G3.yaml` notes) | **Moved** by the product owner (tasks feedback 1 B2): now due before any sandbox or live use of CON-16. Reason: the build does not depend on the answer; DEC-F037-16 keeps the restrictive handling (not published, sent only in the one read back to the issuing portal, never logged or put in an error, loopback mock only, CON-16 never live). The catalogue owner and compliance owner set the class before then. OI-04 stays open |
| T1 (high) | T069 written after its code | T069 now runs in Phase 4 before T022 |
| T3 (missed by the first analysis) | T032 built the 5,000 ms abort, 1 MiB ceiling and error categories in Phase 5; their tests were in Phase 9 | New T076 writes those cases before T032 |
| U1 | T040 claimed all of T036 | T040, T043, T046 and T052 say which cases pass at each point |
| F1 | Two joined table rows | Split |

Also tightened: refusal categories at the ports (T028), every operation of both ports (T029), further position refusals (T035), contract-file and `bad_data` assertions (T018, T019, T036), portal seed version (T019), receipt and page-shape checks (T044, T048), departure and re-published consultation (T055, T056), start-path failing runs (T024, T025, H1), the carried-requirements test now before its document (T071 before T070).

No duplicated requirements and no unresolved placeholders were found.

## Coverage summary

| Requirement | Has task? | Test tasks | Build tasks | Notes |
|---|---|---|---|---|
| FR-001 | Yes | T033, T035 | T039 | |
| FR-002 | Yes | T041 | T043 | |
| FR-003 | Yes | T041 | T043 | |
| FR-004 | Yes | T034 | T039 | |
| FR-005 | Yes | T044, T045 | T046 | |
| FR-006 | Yes | T019, T036, T059 | T023, T046 | |
| FR-007 | Yes | T034, T036, T042 | T030, T039, T043 | |
| FR-008 | Yes | T028, T029 | T031 | |
| FR-009 | Yes | T005, T025 | T006, T040, T046 | |
| FR-010 | Yes | T029 | T032, T054 | OI-04 open, due before sandbox or live use of CON-16 |
| FR-011 | Yes | T028, T036 | T030, T039, T046, T053 | |
| FR-012 | Yes | T076, T047, T049, T050 | T032, T051 | |
| FR-013 | Yes | T035, T047 | T037, T051 | |
| FR-014 | Yes | T028, T029 | T031, T040 | |
| FR-015 | Yes | T048 | T052 | |
| FR-016 | Yes | T076, T048 | T032, T052 | |
| FR-017 | Yes | T076, T047, T049 | T032, T051 | |
| FR-018 | Yes | T028, T029 | T031, T032 | |
| FR-019 | Yes | T003, T018, T019, T036, T071 | T038, T040, T070, T073 | |
| FR-020 | Yes | T018, T019 | T022, T023 | |
| FR-021 | Yes | T055 to T058 | T060 to T063 | T064 runs F-043 tests unedited (G3 condition) |
| FR-022 | Yes | T004, T018, T020, T021, T024, T068, T069 | T022, T023, T026, T027 | |
| FR-023 | Yes | T005, T025, T065 | T006, T022, T023, T066 | |
| FR-024 | Yes | T008, T009 | T013, T014 | |
| FR-025 | Yes | T008, T009 | T013, T014 | |
| FR-026 | Yes | T007, T067 | T012 | |
| FR-027 | Yes | T010 | T011, T015 | |
| NFR-001 | Yes | T028, T068 | T031, T074 | |
| NFR-002 | Yes | T020 | T022, T023, T070 | |
| NFR-003 | Yes | T024, T069 | T027 | |
| NFR-004 | Yes | T010 | T015 | |

Success criteria SC-001 to SC-008 map to test ids in `test-strategy.md` "Success criteria to tests", and each of those ids is written by a task (**Inferred** from reading both files).

**Requirements without tasks**: none. **Tasks without a requirement**: none.

`python3 governance/scripts/check_traceability.py --feature 037 --stage tasks` (**Observed**): passed, with no requirement without a task, no task without a trace id and no unknown id.

## Constitution alignment

No breach.

- P10 test first: every behaviour has a test task placed before its build task (**Inferred** from the task order). T2 lists the tests that check what is already built.
- P21 does not apply: no screen (C1).
- P5: contracts before code (T003). P6 and P19: no lodge operation (T036), and the portal refuses the hub identity (T019, T059). P7: one viewer per item (T025, T065). P9: location refused unless Australia (T028). P10 served when started: T024, T025, T059 and T065. P18: mocks before connectors (Phase 4 before Phases 5 to 8).

## Register checks (B07 rule 5)

- Systems and connectors: SYS-006/CON-08, SYS-013/CON-15 and SYS-023/CON-16 are in `integration-catalogue.yaml` (**Observed** in the first analysis; the register is unchanged by this revision).
- Controls: every `GTE-*` id in the plan's Constitution Check is in `gate-catalogue.yaml` (as above).
- Direct calls: none planned.
- Glossary: R1.

## Metrics

- Total requirements: 31 (FR-001 to FR-027, NFR-001 to NFR-004), plus 8 success criteria
- Total tasks: 76 (T001 to T076), plus 4 human actions (H1 to H4)
- Coverage: 100% (31 of 31 requirements have at least one task)
- Ambiguity count: 0
- Duplication count: 0

## Next actions

1. G4: approve or reject. In `G4.yaml`, record that OI-04 moves to "before any sandbox or live use of CON-16", with its reason, and accept D1.
2. Plan H1 straight after T016.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` | G2 | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` | G3 | `148f16e53279` |
| `specs/037-public-feeds-and-consultation/tasks.md` | Draft, revision 2 | `7ab0175d40f5` |
| `specs/037-public-feeds-and-consultation/test-strategy.md` | G3 pack, one row added | `c5a5d1c4bbad` |
| `specs/037-public-feeds-and-consultation/data-model.md` | G3 | `341d7dc240bc` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `specs/037-public-feeds-and-consultation/review/tasks-feedback-1.md` | Tasks gate feedback 1 | — |
| `governance/approvals/037-public-feeds-and-consultation/G3.yaml` | 2026-12-08 | — |
