Ready for review

# Specification Analysis Report — F-050 Design system and modern UI theme

Stage: analyze, revision 2 (re-checked after tasks feedback 1, `review/tasks-feedback-1.md`, 6 Dec 2026). Read-only for
requirements: the only change to `spec.md` is the status column of its scope coverage table ("carried to F-051"); the
requirements are untouched. The checks below were **read against the files**; the scripts were **not run** in this
revision (`check_gate.py` and `check_traceability.py` need an interpreter this session could not start), so the
revision-1 script results are history, not evidence for these files.

Artifacts analysed: `spec.md` (`ea5835680ebf`, coverage table edited), `plan.md` (`70e7e881c8bd`, G3-approved),
`tasks.md` (revision 2, 40 tasks), `review/moved-to-F-051.md`, with `contracts/design-system-ui.md`, `data-model.md`,
`test-strategy.md` and `checklists/open-items.md` for cross-checks.

## What changed since revision 1

Revision 1 had 68 tasks against the project cap of 40 (bd04161). Tasks feedback 1 decided the split: US4 (work record
family), US5 (light social feed family), US6 (keyboard shell, Ctrl-K, Ask pane frame) and US7's adoption guide move to
the proposed follow-up feature F-051; F-050 keeps Phases 1 and 2, US9, US2, US1, US10, US3, the style guide page
(FR-045, FR-052) with F-050's sections only, and the US8 proof tasks, joined where one reviewable change, to 40 tasks
(T001 to T040). No test-first step and none of the seven G3 conditions was dropped (table at the top of `tasks.md`).

## Findings

| ID | Severity | Status | Summary | Where it stands now |
|---|---|---|---|---|
| C1 | MEDIUM | Fixed | The rule "a task that adds a literal fails lint" conflicted with the report mode of the token-use check | `tasks.md` rules: report mode until T036, each build task shows 0 findings for its own files, `npm run lint` fails from T036 |
| C2 | MEDIUM | Fixed | CR-driven reply-shape changes were labelled locator changes | Third class in the rules, in T015, and listed apart in T036 |
| C3 | MEDIUM | Open (spec owner) | FR-017 (d) lists three checked states; plan and tasks add a fourth, "Not checked by a person" (G3 condition 3, OI-F050-03) | Add the fourth state to FR-017 (d) when OI-F050-03 is decided, re-approving G2. Tasks T013, T014 need no change |
| C4 | MEDIUM | Carried to F-051 | FR-029 sets highlight facts for three of its four work-record types, none for a position | F-051 (FR-029 moved) |
| C5 | MEDIUM | Carried to F-051 | The word scan for "rating" versus a risk's rating words | F-050 builds no risk screen; T017 scans for the banned words about a person and says the risk allow-list is F-051's |
| C6 | MEDIUM | Fixed | The strip for an unreadable or most restrictive sensitivity was untested (P7) | T014 asserts the Ministerial – restricted badge and never "General" |
| C7 | MEDIUM | Fixed | T053 listed F-010's `route-decision.ts` that the plan does not | T032 says to confirm first, list the reason in `implementation-notes.md` and cover with F-010's route tests plus TS-15 |
| C8 | LOW | Fixed | T020 may touch `mocks/ring-fence-probe/` while the plan says no mock changes | T015 says the probe registry is a test tool and not a D11 mock change, and notes it |
| C9 | LOW | Fixed | T010 second-profile run order unclear | T008 says the second-profile run is repeated in T010 and T035 |
| C10 | LOW | Fixed | T003's first failing run was weak evidence | T003 records "0 files written, expected screens × 3" |
| C11 | LOW | Open (spec owner) | FR-045 says "not live"; plan and tasks say exactly `simulated` or `sandbox` (stricter, fails closed) | Align the spec at its next change |
| C12 | LOW | Open (spec owner) | FR-024 says "panel"; G3 decided tab content shown once | Align the term at the next spec change |
| C13 | LOW | Open (spec owner) | Story 10 scenario 8 does not quote the FR-060 words | Asserted by T022 and T024; gap listed in `implementation-notes.md` (T038) |
| C14 | LOW | Open (spec owner) | `spec.md` header says "Status: Draft" and the footer "G2: not approved" | Spec owner at the next spec change |
| C15 | LOW | Gone | T048's dependency on the assistant panel | T048 moved to F-051 |
| C16 | LOW (process) | Open | `tasks.md` and the new files are not committed by this stage | A person or the sdd driver commits them before G4 is approved |
| C17 | LOW | New, open | `check_traceability.py` reads only task lines, so it will list FR-020, FR-021, FR-029 to FR-041 (FR-041 in part), FR-044, SC-010 and SC-011 as "requirements without tasks". They are carried to F-051 by decision, recorded in `spec.md`'s coverage table and in `tasks.md` "Coverage" | The approver reads that list as the carried list; the script is not changed (human-owned) |
| C18 | LOW | New, open | `spec.md` changed (coverage table only), so the G2 hash is stale and `tasks.md` cites the new hash `ea5835680ebf` | A person re-approves G2 with G4 (AGENTS.md "Stale approvals") |

No CRITICAL finding: no constitution MUST is broken, every requirement F-050 keeps has a test task before its build task,
and no task contradicts the plan.

## Coverage summary

Requirements covered by at least one task: **FR-001 to FR-063 less the carried list, NFR-001 to NFR-003, SC-001 to
SC-015 less SC-010 and SC-011**. Carried to F-051: FR-020, FR-021, FR-029 to FR-041 (FR-041's preview-card check stays in
T037), FR-044, SC-010, SC-011, and the shell, board, matrix and feed parts of FR-007, FR-019 and FR-049. Detail:
`tasks.md` "Coverage".

| Requirement key | Test → build | Notes |
|---|---|---|
| FR-001 to FR-015 | T003, T004, T006, T014, T017, T022, T033, T035 → T007 to T010, T016, T018 to T020 | FR-007 motion for drawer and Ask pane carried |
| FR-016 to FR-018 | T001, T006, T013, T014, T025, T037 → T010, T015, T016, T024, T026, T030 | C3 |
| FR-019 | T003 → T021 | Theme and SIMULATED DATA tag only; slim header and navigation groups carried |
| FR-022 to FR-028 | T025 → T027 to T029 | FR-049 chart parts only |
| FR-042, FR-043 | T003, T006, T036 → T009, T020, T021, T027 to T030 | C2 |
| FR-045, FR-052 | T013, T031 → T032 | C7, C11; F-050 sections only |
| FR-046 to FR-048 | T003, T017, T033, T034 → T005, T018, T033 to T035 | |
| FR-050 to FR-052 | T011 → T012 | Pack covers F-051's cases too |
| FR-053 to FR-063 | T017, T022, T034 → T018, T023, T024, T029 | C13; FR-061 is a Story 10 pattern and stays |
| NFR-001 to NFR-003 | T001, T003, T004, T011, T017, T033 → T012, T035, T037, T040 | |
| SC-001 to SC-009, SC-012 to SC-015 | as `tasks.md` "Coverage" | |
| FR-020, FR-021, FR-029 to FR-041, FR-044, SC-010, SC-011 | carried to F-051 | `review/moved-to-F-051.md` |

**Unmapped tasks**: none. Every task line carries trace ids, and each id is in the spec (read against `spec.md`).

## Constitution alignment

| Principle | Result |
|---|---|
| P1 Traceable | Pass for what F-050 keeps; the carried ids are listed (C17) |
| P3 One definition | Pass: `status-tones.ts`, `initials.ts` replace copies (T016, T018); `pinned-order.ts` moves to F-051 |
| P5 Contracts first | Pass in order: T001 and T002 precede code; Spectral lint stays Open for the tech lead (G3 condition 5) |
| P7 One access rule, fail closed | Pass; C6 fixed in T014; C7 fixed in T032 |
| P10 Test first, served when started | Pass: each build task follows a failing test; card view and `/design-system` reached through `start:local` (T013) and the probe |
| P13 Accessibility | Pass: T003, T017, T035 |
| P15, P16, P19 | Pass: no new package (T004 scan), brand by settings (T035), no send (T022 network spy) |

No constitution conflict found.

## Metrics

- Total requirements in `spec.md`: 81 (FR-001 to FR-063, NFR-001 to NFR-003, SC-001 to SC-015)
- Carried to F-051 by decision: 18 whole ids (FR-020, FR-021, FR-029 to FR-041, FR-044, SC-010, SC-011) and the named parts of three others
- Total tasks: 40 (T001 to T040), at the cap
- Ambiguity count: 0 open (C4 and C5 carried)
- Inconsistency count: 5 open (C3, C11, C12, C14, C18)
- Other (process, wording): 3 open (C13, C16, C17)

Critical Issues Count: 0

## Next actions

- No CRITICAL issue, so G4 may be decided once `tasks.md`, the new files and the `spec.md` table edit are committed (C16, C18).
- Run `check_traceability.py --feature 050 --stage tasks` and `check_gate.py --feature 050 --gate G3`; expect the C17 list.
- C3, C11 to C14 are spec wording for the spec owner at the next G2 change; none blocks the build.
- The F-051 roadmap entry is the product owner's to add (`features.yml` is human-owned).
- Open items carried, unchanged: OI-F050-01 to -08. OI-F050-08 (new glossary terms) is due at G4.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved; coverage table edited | `ea5835680ebf` |
| `specs/050-design-system-and-modern/plan.md` | G3-approved | `70e7e881c8bd` |
| `specs/050-design-system-and-modern/tasks.md` | tasks stage, revision 2 | see G4 pack |
| `specs/050-design-system-and-modern/review/moved-to-F-051.md` | tasks feedback 1 | see file |
| `specs/050-design-system-and-modern/data-model.md` | G3-approved | `e39b9fd1fb97` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | G3-approved | `da6be9776590` |
| `specs/050-design-system-and-modern/test-strategy.md` | plan stage | `5f97d926bef3` |
| `specs/050-design-system-and-modern/checklists/open-items.md` | plan stage | as in repo |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `prompts/analyze-report.md` | unversioned | as in repo |
