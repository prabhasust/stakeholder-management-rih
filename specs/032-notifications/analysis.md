# Specification Analysis Report — F-032 Notifications

**Ready for review** after tasks feedback round 2. 0 critical findings. Open items are held for people (see Findings).

Stage: analyze (read-only for `spec.md`, `plan.md`; `tasks.md` revised in this round). Regenerated on 2026-12-18 after
`review/tasks-feedback-1.md` and `review/tasks-feedback-2.md`. `check_traceability.py --feature 032 --stage tasks` printed `TRACEABILITY PASSED` after the round 2 edits (**Observed**, this session).
Traceability: `python3 governance/scripts/check_traceability.py --feature 032 --stage tasks` printed
`TRACEABILITY PASSED` (**Observed**, this session). The G3 gate check was not re-run here: applying feedback is not a gated step.

Critical Issues Count: 0

## Findings

Round 1 findings and how `tasks.md` now handles each. Status is **Resolved** (fixed in `tasks.md`), **Held** (needs a person) or **Accepted**.

| ID | Severity | Location | Summary | Status and where |
|----|----------|----------|---------|------------------|
| C1 | CRITICAL (round 1) | T074, T085, T124; plan.md:134 | P21 pictures: seven states, started system, light theme | **Resolved.** T074 and T085 cover all seven states (loading, empty, unread, all read, error, capture summary shown, risk escalation fixed) from `npm run start:local`, light theme. T124 brings `test-strategy.md` T-PIC-01 into line during implement. |
| I1 | HIGH | T055, T056, T064, T126 | Phase 5 tests needed later phases | **Resolved.** Each test is split: the Phase 5 part covers the mock and the sending job and is recorded by T064; the closing part (doors and one delivery of each of the 6 kinds) is written in Phase 5 as expected-red and run and recorded in T126 after Phase 11. No path is wired by hand. |
| U1 | HIGH | hand-offs; T035, T107, T051, T053, T054, T056, T086, T090, T093, T096, T104 | Job refused until SYS-006 line is listed | **Held.** Owner approved both SYS-006 lines on 18 Dec; the record is being committed on the base by the owner. Each named task now says it depends on the SYS-006 notification delivery line and is recorded expected-blocked (as T097), never passing, if the line is not on the branch. G4 is not approved until the line is on the base and merged here. |
| G1 | HIGH | T122; plan.md:476 | G3 condition: "six operations on five paths" | **Resolved in tasks.** T122 changes the line during implement; `plan.md` is listed in the G5 pack for re-approval. `plan.md` itself is unchanged at this gate, as ruled. |
| E1 | MEDIUM | T127, T099, T100 | CR-F032-03: F-021 TS-15 and TS-16, and `readReminderConsulted` in CON-08 | **Resolved.** T127 writes the tests first and records a failing run before T099 and T100; T100 adds `readReminderConsulted` in `connectors/record-store/` and the RS-23 rule. No F-021 test is weakened. |
| I2 | MEDIUM | T097; coverage row FS-COM-02 | Spec says consulted and informed; catalogue lists informed only | **Accepted.** T097 states FS-COM-02 stays expected-blocked until OI-F032-CONSULTED closes (with the same SYS-006 record as U1). Coverage row reads "Covered (blocked until OI-F032-CONSULTED closes)". |
| I3 | MEDIUM | T096, T123; DEC-F032-10; data-model.md:32, :120 | Reminder time zone fixed to Canberra against spec A-02 and P16 | **Resolved in tasks.** T096 reads the hub's configured time zone setting; no client place name in code. T123 brings DEC-F032-10 and data-model lines 32 and 120 into line, listed for re-approval at G5. |
| D1 | MEDIUM | T044, T106 | Probe door ids registered twice, once before the doors exist | **Resolved.** One registration, in T106 after T080. T044 registers nothing. |
| F1 | LOW | T093, T095, T103 | `BRU-008` and `BRU-012` | **Resolved.** Tasks use BRU-08 and BRU-12 (the traceability script prints them zero-padded as BRU-008 and BRU-012; that is its own formatting). |
| L1 | LOW | T111, T112 | Both `[P]` on the same file | **Resolved.** `[P]` removed from T112; the parallel list says T112 runs after T111. |
| L2 | LOW | T110, T105, T120 | Mis-tags | **Resolved.** T110 is FR-027 and SIM-MCK-12; T105 has FR-013. T120 is a process task; it carries NFR-003 only because the traceability script needs one id (it failed with none). |
| L3 | LOW | T084, T114 | File paths left to be found | **Resolved in part.** T114 names F-017's test files (`tests/integration/outlook-mail-mock.test.ts`, `tests/integration/outlook-calendar-mock.test.ts`, from F-017 tasks.md). T084 stays "to be found": `plan.md` does not name the paths and a search finds only `docs/roadmap.md`. Kept in the G4 pack disclosure. |
| S1 | MEDIUM | T125 | E05 check 7: tests a person runs in sandbox are not marked | **Resolved in tasks.** T125 marks them in `test-strategy.md`; listed for re-approval at G5. |
| R2-1 | HIGH (round 2) | T128, T127, T099, T097; `data/synthetic/commitment-answer-key.ts` | T127 and T099 relied on consulted recipients in F-021's answer key (TS-15) that the file lacks and no task added | **Resolved in tasks; blocked on OI-F032-CONSULTED.** T128 (before T127) adds `consultedIds` to the overdue reminders, filtered by `sees`, derived from the generated pack (P10), runs `npm run generate` and `npm run validate`, and leaves F-021's existing expectations unchanged. T127 (a) is expected-blocked, not passing, until the SYS-006 record closes OI-F032-CONSULTED. |
| R2-2 | MEDIUM (round 2) | hand-offs; T127 | G5 re-approval list; `[P]` on a task writing F-021 files | **Resolved.** `due-reminders.ts`, F-021's contract and tests and the answer key are on the re-approval list. Hand-offs say T127 writes F-021-owned files and stays `[P]` only while no other Phase 11 task writes them (none does). |
| Z1 | MEDIUM | whole list | 128 tasks (T001 to T128) is over MAX_TASKS 40 | **Held.** The list is kept whole. The size decision is held for the owner and recorded at the gate, not by the author. |

## Coverage summary

All 47 FRs and 5 NFRs have at least one task (**Observed**, traceability script after the round 2 edits, 128 tasks). Coverage: 52/52 = 100%.

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T086, T090, T096, T098 | Consulted part blocked (I2) |
| FR-002 | Yes | T096 to T102, T123, T127, T128 | T097 expected-blocked until OI-F032-CONSULTED closes |
| FR-003 to FR-005 | Yes | T027, T028, T086 to T095 | Need the SYS-006 line (U1) |
| FR-006 | Yes | T076, T079 | Picture state added (C1) |
| FR-007, FR-008 | Yes | T007, T012, T017, T051, T053, T056, T062, T096, T126 | Closing part of T056 in T126 |
| FR-009 to FR-013 | Yes | T005 to T017, T022 to T028, T054, T072, T077, T103 to T106 | — |
| FR-014 to FR-017 | Yes | T008, T013, T015, T016, T072 to T085, T122, T124 | — |
| FR-018 to FR-029 | Yes | T049 to T071, T125, T126 | Closing part of T055 in T126 |
| FR-030 to FR-039 | Yes | T002, T004, T029 to T048 | — |
| FR-040 | Yes | T114, T117, T119 | Not built (by design) |
| FR-041 | Yes | T035, T103, T104, T106, T107 | One registration (D1) |
| FR-042 to FR-045 | Yes | T017 to T028, T049 to T063, T091, T118 | U1 |
| FR-046, FR-047 | Yes | T023, T024, T072, T075, T077, T084, T093, T094, T104 | — |
| NFR-001 to NFR-005 | Yes | T003, T056, T066, T067, T109, T112, T113, T126 | — |
| SC-001 to SC-012 | Yes | via the FRs above | SC-001 consulted part blocked (I2) |

Requirements without tasks: none. Tasks without trace IDs: none (**Observed**). Process tasks: T003, T115, T120, T121.

## Constitution alignment

- **P21**: C1 resolved in `tasks.md`; evidence at G5.
- **P10**: job-dependent tests are expected-blocked, never counted passing, while the SYS-006 line is missing (U1).
- **P6**: the job's no-user use depends on the SYS-006 catalogue record (U1, held for the owner).
- **P16**: I3 resolved in tasks (time zone read from the setting).
- P1, P3, P5, P7, P9, P13, P18, P19, P20: no conflict found.

## Plan documents the tasks change (for re-approval at G5)

`plan.md` (T122, T123), `data-model.md` (T123), `test-strategy.md` (T124, T125), F-023 event contract (T091), F-021 reminder contract (T099), `packages/commitment-rules/due-reminders.ts` and F-021's changed contract and tests (T099, T127), `data/synthetic/commitment-answer-key.ts` (T128), `nfr-verification-plan.md` (T113).

## Metrics

- Total requirements: 52 (47 FR + 5 NFR); 12 success criteria
- Total tasks: 128
- Coverage: 100% (requirements with at least one task)
- Ambiguity count: 0
- Duplication count: 0 (D1 resolved)
- Critical Issues Count: 0

## Next actions

1. A person: the owner commits the SYS-006 catalogue record on the base and merges it into `sdd/F-032` before G4 (U1, I2).
2. A person: the owner decides the size question (Z1) at the gate.
3. Reviewer: re-check the G4 pack against this report.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/032-notifications/spec.md` | G2-approved | `38f05b030ac2` |
| `specs/032-notifications/plan.md` | G3-approved, unchanged | `b673427f9ea6` |
| `specs/032-notifications/tasks.md` | tasks stage, revised round 2 | not hashed (changes on every edit) |
| `specs/032-notifications/review/tasks-feedback-2.md` | round 2 | not hashed |
| `specs/032-notifications/data-model.md` | G3-approved | `427307cda278` |
| `specs/032-notifications/test-strategy.md` | plan stage | `566ec43f751c` |
| `specs/032-notifications/change-requests.md` | plan stage | `4c2102697ab0` |
| `specs/032-notifications/review/tasks-feedback-1.md` | round 1 | not hashed |
| `prompts/author-self-check.md` | unversioned | `1bc0523273b1` |
