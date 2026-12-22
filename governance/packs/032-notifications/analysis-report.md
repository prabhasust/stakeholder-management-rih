# Specification Analysis Report — F-032 Notifications

**Blocked**: 1 critical finding (C1). G4 should not pass until `tasks.md` is corrected.

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`). Run on 2026-12-18 by the analyze agent (role B07).
Gate check before the run: `python3 governance/scripts/check_gate.py --feature 032 --gate G3` printed
`GATE CHECK PASSED` (**Observed**). Traceability: `check_traceability.py --feature 032 --stage tasks` printed
`TRACEABILITY PASSED` (**Observed**).

Critical Issues Count: 1

## Findings

| ID | Severity | Location | Summary | Recommendation |
|----|----------|----------|---------|----------------|
| C1 | CRITICAL | tasks.md:172 (T074); plan.md:134 (P21 row); constitution P21 | Constitution P21 says a screen counts as built only with pictures of every state the plan lists, taken from the system started by the one start command. The plan lists these states: loading, empty, unread, all read, error, **capture summary shown** and risk escalation fixed, in the light theme, from the started system. T074 omits "capture summary shown". It also does not say the pictures come from the started system or name the theme. Doing T074 as written leaves a P21 gap, so the tasks contradict the plan. (`test-strategy.md:52` T-PIC-01 has the same omission.) | Edit T074 (and T085's record step) so the pictures are taken from the system started by `npm run start:local`, in the light theme of `design/design-system.md`, in all seven plan states including "capture summary shown". |
| I1 | HIGH | tasks.md:131 (T055), :132 (T056), :143 (T064); :181 (T080); :197, :208, :218, :233 | Phase 5 (T064) must record T055 and T056 as passing, but they need later phases. T055 (T-START-01) needs the started system to serve "the notification operations", which T080 builds in Phase 7. T056 (T-PERF-01) needs one delivery of each of the 6 kinds, but those raise paths are built in Phases 8–11 (T087/T088, T091, T094, T101). Either T064 cannot be met, or the tests would be wired by hand, which P10 reports as a gap. | Move T055 and T056 (or their pass record) to after Phase 11, for example into T108 or a new closing run. Or split them: the Teams mock and job part in Phase 5, the door and per-kind part after Phase 11. |
| U1 | HIGH | tasks.md:131 (T055), :272; plan.md:119, :447; integration-catalogue.yaml:142 | OI-F032-SVC-OUTBOX is still open (**Observed**: SYS-006 `acts_as` does not list the job's row create, claim, read or choice-read use). Until it is listed, the `notification-send` job is refused at registration (G3 notes; `checklists/open-items.md:44`). Many tests need the started job to send: T035/T107, T051, T053, T054, T056, T086, T090, T093, T096, T104. Only T097 is marked expected-blocked, and no task says how the others run while the job is refused. Wiring the job past the catalogue check by hand would be a P10 gap. | A person closes OI-F032-SVC-OUTBOX before implement starts. If not, edit `tasks.md` to mark the job-dependent tests expected-blocked, the same way as T097, and say that they are not counted as passing. |
| G1 | HIGH | governance/approvals/032-notifications/G3.yaml (notes); plan.md:476 | G3 condition not met: "In the tasks stage, change plan.md line 476 to 'six operations on five paths'". `plan.md` still has the G3 hash `b673427f9ea6`, line 476 still reads "Five doors and two screens", and no task makes the change. The wording also clashes with plan.md:46 and T080 ("six operations on five paths"). | A person, or a re-run of the tasks stage, makes the plan.md:476 edit (or adds a task for it). Re-approve G3 for that one-line change at the code gate. |
| I2 | MEDIUM | spec.md:296 (FR-002 step 1); integration-catalogue.yaml:142; tasks.md:229 (T097), :232 (T100) | Spec FR-002 says step 1 reads "the consulted and informed relationships". The catalogue (higher authority, A4) lists only "the informed relationship" (**Observed**). So FS-COM-02, Story 1 scenarios 9 and 10, and the consulted part of SC-001 have only expected-blocked coverage (T097). The spec's coverage row calls FS-COM-02 "Covered". This was accepted at G3 as OI-F032-CONSULTED. | Keep as is, but the G4 approver should see that FS-COM-02 cannot pass until the catalogue owner closes OI-F032-CONSULTED. |
| E1 | MEDIUM | change-requests.md:47–56 (CR-F032-03); tasks.md:231 (T099), :232 (T100) | CR-F032-03 also requires (a) F-021's TS-15 and TS-16 answer-key expectations to gain consulted recipients and (b) CON-08's reminder read to gain `readReminderConsulted`. No task updates F-021's TS-15 and TS-16. T100 names the background adapter and RS-23 but not the CON-08 connector. Changing R-4 without the matching F-021 tests risks red F-021 tests, or tests weakened to pass (P10). | Add both to T099/T100 (or a new task): change F-021's TS-15 and TS-16 from the answer key, and add `readReminderConsulted` in `connectors/record-store/`. |
| I3 | MEDIUM | spec.md:408 (A-02); data-model.md:32, :120; plan.md:434 (DEC-F032-10); tasks.md:228 (T096) | Spec A-02 says reminder "local time" is the hub's configured time zone setting. Data-model, plan and T096 instead fix it to "Canberra" (event key `canberraDay`, setting "Canberra time"). Fixing a client location in code conflicts with A-02 and P16 (client specifics are settings). | Read the hub's time zone setting in place of "Canberra", or record a decision that Canberra is that setting's default. Change T096's wording to match. |
| D1 | MEDIUM | tasks.md:101 (T044), :246 (T106) | Duplication and ordering: both T044 (Phase 3) and T106 (Phase 12) add the three probe door ids to `mocks/ring-fence-probe/door-registry.ts`. T044 registers the doors before T080 builds them (Phase 7), so `npm run probe` may fail at the checkpoints of Phases 3–6. | Keep a single registration task, placed after T080 (merge T044 into T080 or T106). |
| F1 | LOW | tasks.md:217 (T093), :219 (T095), :243 (T103) | ID drift: the tasks use `BRU-008` and `BRU-012`, but the baseline and spec use `BRU-08` and `BRU-12` (**Observed** in `governance/baseline/`). | Use `BRU-08` and `BRU-12`. |
| L1 | LOW | tasks.md:256 (T111), :257 (T112) | T111 and T112 are both marked `[P]` but write the same file, `implementation-notes.md`. That breaks the `[P]` definition (tasks.md:11). | Remove `[P]` from one of them, or give them separate output files. |
| L2 | LOW | tasks.md:255 (T110), :265 (T120), :245 (T105), :316 | Mis-tags: T110 (observability, request id) is tagged FR-017 and NFR-UX-01 instead of FR-027 and SIM-MCK-12. T120 (PR reading note) is tagged FR-032. T105 tests the wording audit but has no FR-013 tag, although the coverage table lists T105 under FR-013. | Correct the tags so the coverage table and the task tags agree. |
| L3 | LOW | tasks.md:185 (T084), :259 (T114) | File paths are left to be found during implementation (the find, correct and export procedure and its notice; F-017 tests under `tests/contract/`). This is already disclosed in the G4 pack. | Accept, or fill in the paths before implement starts. |

## Coverage summary

All 47 FRs and 5 NFRs have at least one task (**Observed**, traceability script). Coverage: 52/52 = 100%.

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T086, T090, T096, T098 | Consulted part blocked (I2) |
| FR-002 | Yes | T096–T102 | T097 expected-blocked (OI-F032-CONSULTED); CR follow-ups missing (E1) |
| FR-003 to FR-005 | Yes | T027, T028, T086–T095 | Need the job running (U1) |
| FR-006 | Yes | T076, T079 | Picture state missing (C1) |
| FR-007, FR-008 | Yes | T007, T012, T017, T051, T053, T056, T062, T096 | T056 order (I1) |
| FR-009 to FR-013 | Yes | T005–T017, T022–T028, T054, T072, T077, T103–T106 | — |
| FR-014 to FR-017 | Yes | T008, T013, T015, T016, T072–T085 | FR-017 pictures (C1) |
| FR-018 to FR-029 | Yes | T049–T071 | T055 order (I1) |
| FR-030 to FR-039 | Yes | T002, T004, T029–T048 | — |
| FR-040 | Yes | T114, T117, T119 | Not built (by design) |
| FR-041 | Yes | T035, T044, T103, T104, T106, T107 | D1 |
| FR-042 to FR-045 | Yes | T017–T028, T049–T063, T091, T118 | U1 |
| FR-046, FR-047 | Yes | T023, T024, T072, T075, T077, T084, T093, T094, T104 | — |
| NFR-001 to NFR-005 | Yes | T003, T056, T066, T067, T109, T112, T113 | — |
| SC-001 to SC-012 | Yes | via the FRs above (SC-003 T056; SC-010 T035/T107; SC-011 T031/T033; SC-012 T065) | SC-001 consulted part blocked (I2) |

Requirements without tasks: none. Unmapped tasks: none (T003, T115, T120, T121 are process or closing tasks).

## Constitution alignment

- **P21**: C1 (CRITICAL).
- **P10**: at risk through I1 and U1 if job-dependent tests are wired by hand. Not a violation in the text, so HIGH.
- **P6**: the job's no-user use is not listed yet (OI-F032-SVC-OUTBOX). The plan records this as a condition; simulated mode only.
- **P16**: I3 (Canberra fixed in place of a setting).
- P1, P3, P5, P7, P9, P13, P18, P19, P20: no conflict found.

## Metrics

- Total requirements: 52 (47 FR + 5 NFR); 12 success criteria
- Total tasks: 121
- Coverage: 100% (requirements with at least one task)
- Ambiguity count: 0 (no unresolved placeholder found by search)
- Duplication count: 1 (D1)
- Critical Issues Count: 1

## Next actions

1. Fix C1 in `tasks.md` (T074 and T085): seven states, light theme, pictures from the started system. Re-run `/speckit-analyze`.
2. Fix I1 by moving the pass record of T055 and T056 to after Phase 11.
3. For U1: a person closes OI-F032-SVC-OUTBOX, or `tasks.md` marks the job-dependent tests expected-blocked.
4. For G1: a person makes the plan.md:476 edit that G3 required.
5. MEDIUM and LOW items (I2, E1, I3, D1, F1, L1–L3) may be fixed in the same `tasks.md` revision.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/032-notifications/spec.md` | G2-approved | `38f05b030ac2` |
| `specs/032-notifications/plan.md` | G3-approved | `b673427f9ea6` |
| `specs/032-notifications/tasks.md` | tasks stage, unapproved | `b3c1e893aa79` |
| `specs/032-notifications/data-model.md` | G3-approved | `427307cda278` |
| `specs/032-notifications/test-strategy.md` | plan stage | `566ec43f751c` |
| `specs/032-notifications/change-requests.md` | plan stage | `4c2102697ab0` |
| `.specify/memory/constitution.md` | current | `b181f3125d7d` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `aa66592a6a79` |
| `governance/approvals/032-notifications/G3.yaml` | 2026-12-18 | not hashed |
| `prompts/analyze-report.md` | unversioned | not hashed |
