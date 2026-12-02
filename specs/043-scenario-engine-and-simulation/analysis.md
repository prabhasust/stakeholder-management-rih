# Specification Analysis Report — F-043 Scenario Engine and Simulation Support

**Ready for review.** Read-only analysis of `spec.md`, `plan.md` and `tasks.md` against the constitution (v1.1.0) and the registers. Revised after tasks feedback 1 (`review/tasks-feedback-1.md`, product owner, 2026-12-01). The analysis changed none of the three files.

- **Gate check (Observed, first pass):** `check_gate.py --feature 043 --gate G3` printed GATE CHECK PASSED (WVR-001 in force). Not re-run for this revision.
- **Approval hashes (Observed):** `spec.md` `cd55dda472ea` matches G2.yaml. `data-model.md` `9681deeabcc6` matches G3.yaml. `plan.md` is now `e6a384496534`; G3.yaml holds `c316f73c9cb4`. The only change is the PD-16 decision recorded in the plan table and its lead-in sentence (feedback instruction). A person re-approves it with G4, as `AGENTS.md` allows for plan documents the feedback told the author to update.
- **Traceability (Observed):** `check_traceability.py --feature 043 --stage tasks` printed TRACEABILITY PASSED. Requirements without tasks: none. Tasks without trace IDs: none. IDs in tasks that are not in the spec: none.
- **Registers (Observed, first pass; unchanged by the edits):** every SYS and CON ID the plan names is in `integration-catalogue.yaml`, and every GTE control in the Constitution Check is in `gate-catalogue.yaml`. Every test ID in `tasks.md` is in `test-strategy.md`, and the reverse also holds. The glossary holds only template entries (see I3).
- **Not run:** `.specify/scripts/bash/check-prerequisites.sh`, because it needs approval in this session. All required files were confirmed by listing the folder.

## Findings

| ID | Severity | Status | Location | Summary | Resolution or recommendation |
|---|---|---|---|---|---|
| G1 | HIGH | **Resolved** | plan.md PD-16; tasks.md "Rules every task obeys" | PD-16 (IA-01 and test-harness touchpoints) was open. | Decided: option A, by the product owner as tech lead (`review/tasks-feedback-1.md`). Recorded as Decided in the plan table and in tasks.md; T130 copies it into `implementation-notes.md`. |
| I1 | MEDIUM | **Resolved** | tasks.md T115, T130 | Spec says "government-side parts" report ready; no separate government service exists. | T115 now asserts that the engine's ready line covers the government side. |
| U1 | MEDIUM | **Resolved** | tasks.md T032, T033, T055 | FR-007: a `fault.set` naming a fault other than `error`, `throttled` or `slow` for `direct-call-proxy` had no fixture or test. | T032 adds `proxy-fault-refused.yaml` (`down` on the proxy). T033 expects `unknown-action` naming the step and the `fault` field, and accepts the three allowed faults. T055 builds the rule. No new `RefusalRule`, so `data-model.md` is unchanged (Reviewer note in tasks.md). |
| I2 | MEDIUM | **Resolved** | tasks.md rules, T007, T065 | "Simulation control token" (NFR-007) against the run-bound `MOCK-TOKEN-` credential. | Decided reading: the run-bound `MOCK-TOKEN-` credential of the mock-control extension is the simulation control token. Recorded in tasks.md, T007 and T065; T130 copies it to `implementation-notes.md`. |
| C1 | MEDIUM | **Resolved** | tasks.md T007 | T007 lacked the 429 case that T026 builds. | T007 now tests that the 101st call to one operation in a minute gets 429 with `Retry-After`. |
| C2 | MEDIUM | **Resolved** | tasks.md T130 | SC-008 had no task. | T130 names the three files (`calendar-invite.yaml`, `pam-request.yaml`, `policy-publish.yaml`), the six items the analyst states, and where the result is recorded (`implementation-notes.md`, "SC-008 result"). |
| I3 | MEDIUM | Open (person) | governance/harness/glossary.yaml; plan.md CHK011 | Glossary has template entries only; terms the code names use are not yet approved. | A person adds the terms before G5 (CHK011, Article 3.3 route). T130 lists it as a human action. Keep code names as in `data-model.md` "Fixed values". |
| A1 | LOW | **Resolved** | tasks.md T036, T054 | Weekend steps could be read as uncompressed. | Decided: same factor (208) as the rest of fast timing mode. T036 tests it; T054 states it. |
| I4 | LOW | **Resolved** | tasks.md T091, T130 | Story 3 scenarios name mocks that later features build. | T130 records that they are shown only against the test-only target and the G5 pack does not claim more. |
| D1 | LOW | **Resolved** | tasks.md T055, T094 | `non-government-sender` was written in two files. | `scenario-validator.ts` (T055) owns it as one exported function. `government-side.ts` (T094) calls it. |
| I5 | LOW | **Resolved** | tasks.md T130 | T130 said "Write" for a file earlier tasks start. | T130 now says "Complete". |
| I6 | LOW | **Resolved** | tasks.md T033, T051, T074, T077, T093; Parallel opportunities | `[P]` on tasks that depend on unfinished tasks. | `[P]` removed from those five; the Parallel opportunities lines say what runs first. |
| U2 | LOW | Open (G5 check) | tasks.md T031, T118, T130 | T031 and T118 change existing F-003 and F-002 tests; P10 forbids weakening a test. | T130 records that only the version string and the new output lines changed. The code reviewer checks it at G5. |
| I7 | LOW | **Resolved** | tasks.md "Sources used" | Six rows had no hash. | All rows carry the first 12 characters, except the feedback file, which is listed with its hash too. |

Also applied from the review's "Worth fixing" list: T092's **Proposal** (reaching "not checked" through an unregistered checker while S1 is open) is now named in T130 for `implementation-notes.md`; T130 names which tests a person runs in sandbox mode (none, because F-043 builds no connector).

## Coverage summary

All 35 FRs and 7 NFRs have at least one task and at least one fail-first test task (coverage table in tasks.md, confirmed by `check_traceability.py`). FR-007 now lists T032, T033 and T055 as well.

| Requirement key | Has task? | Task IDs (first test → build) | Notes |
|---|---|---|---|
| FR-001 | Yes | T035, T043, T051 → T053 | |
| FR-002 | Yes | T034, T040 → T003, T004, T052 | |
| FR-003 | Yes | T033 → T055 | |
| FR-004 | Yes | T037, T044 → T056, T064, T066 | |
| FR-005 | Yes | T007, T008, T036 → T019, T054, T062 | Same factor at weekends (A1) |
| FR-006 | Yes | T043, T045 → T057, T070 | |
| FR-007 | Yes | T033, T046, T108 → T055, T064, T069, T113 | Proxy fault refusal (U1) |
| FR-008 | Yes | T015, T043 → T029, T067 | |
| FR-009 | Yes | T012, T046 → T022, T058, T068 | |
| FR-010 | Yes | T039, T093 → T030, T062 | |
| FR-011 | Yes | T007, T009, T043, T045 → T020, T063 | |
| FR-012 | Yes | T010, T047 → T021, T060 | |
| FR-013 | Yes | T038, T041, T093 → T059, T061 | |
| FR-014 | Yes | T037, T048 → T056 | |
| FR-015 | Yes | T011, T049, T108 → T024, T064, T113 | |
| FR-016 | Yes | T007, T010, T049 → T021, T025, T026 | |
| FR-017 | Yes | T013, T014, T042, T044, T050 → T027, T065 | |
| FR-018 | Yes | T050 → T066, T121, T122 | |
| FR-019 | Yes | T090, T091, T093 → T094, T095, T096–T099 | |
| FR-020 | Yes | T090, T091 → T094, T101, T102 | |
| FR-021 | Yes | T091 → T095, T100 | |
| FR-022 | Yes | T018, T033, T090, T091 → T055, T094 | Sender rule owned by T055 (D1) |
| FR-023 | Yes | T012, T015, T072, T074, T078 → T079, T080, T083, T086 | |
| FR-024 | Yes | T073, T074, T075, T077 → T081, T082, T084–T087 | |
| FR-025 | Yes | T075, T076 → T085, T087 | |
| FR-026 | Yes | T103, T104, T108 → T109, T110, T112 | |
| FR-027 | Yes | T105 → T109, T112 | |
| FR-028 | Yes | T103, T106 → T111 | |
| FR-029 | Yes | T013, T014, T107 → T027, T109, T112 | |
| FR-030 | Yes | T115, T116, T117 → T118 | Engine ready line covers the government side (I1) |
| FR-031 | Yes | T013, T016, T018, T117 → T031, T127 | |
| FR-032 | Yes | T015, T016, T017 → T023, T029–T031 | |
| FR-033 | Yes | T051 → 14 sample tasks | |
| FR-034 | Yes | T047, T077 → T005, T060, T061, T081, T085 | |
| FR-035 | Yes | T033, T035 → T053, T055, T058 | |
| NFR-001 | Yes | T037, T119 → T056, T120, T125 | |
| NFR-002 | Yes | T115 → T118 | Reported only; binding at F-048 (PD-01 B) |
| NFR-003 | Yes | T011, T049 → T024 | |
| NFR-004 | Yes | T037, T048 → T056 | |
| NFR-005 | Yes | T041, T076 → T061, T130 | |
| NFR-006 | Yes | T012, T018, T117 → T001, T002, T127, T128 | |
| NFR-007 | Yes | T007, T033, T034, T041, T042, T103 → T026, T052, T055, T065, T112 | 429 now tested in T007 (C1); token reading decided (I2) |
| SC-001 | Yes | T043, T051 | |
| SC-002 | Yes | T119, T120, T125 | Opt-in timed run |
| SC-003 | Yes | T048 | |
| SC-004 | Yes | T073, T074, T077 | Canary part "not run" until F-048 (A-03) |
| SC-005 | Yes | T104, T105 | |
| SC-006 | Yes | T115 | |
| SC-007 | Yes | T051 | |
| SC-008 | Manual at G5 | T130 hand-off | Three files named; result recorded in `implementation-notes.md` (C2) |

**Requirements without tasks:** none (FR and NFR). SC-008 is a manual G5 check with a prepared hand-off in T130.

## Constitution alignment

No principle is breached. Points for the approver, taken from the plan's Constitution Check and confirmed in the tasks:

- **P7 (Conditional)** and **P19 (UNRESOLVED)**: the probe and the IT-127 mark give early warning only. Evidence comes from the G5 ring-fencing test pack and F-036. T130 records the surfaces for that pack. Tasks do not claim more than this.
- **P10**: every build task now comes after a fail-first test task, including the 429 case (T007).
- **P3, P11, P17**: the catalogue has no control for these. T124 keeps the architecture document current (P17).
- **Article 3**: see I3.

## Unmapped tasks

None. Every task carries a trace ID (`check_traceability.py`).

## Metrics

- Total requirements: 42 (35 FR, 7 NFR), plus 8 success criteria
- Total tasks: 131 (T001–T131)
- Coverage: 100% of FR and NFR have at least one task; 7 of 8 SC by test, SC-008 by a prepared manual check
- Ambiguity count: 0 open (A1 resolved)
- Duplication count: 0 open (D1 resolved)
- Findings: 14 raised, 12 resolved by feedback 1. Open: 0 CRITICAL, 0 HIGH, 1 MEDIUM (I3, a person's action), 1 LOW (U2, a G5 check)

Critical Issues Count: 0

## Next actions

- No CRITICAL or HIGH finding is open, so G4 is not blocked by this analysis.
- **At G4 (the tech lead):** re-approve `plan.md` (PD-16 recorded) together with `tasks.md`; `AGENTS.md` expects this stale G3 hash.
- **Before G5 (a person):** I3 (glossary terms, CHK011); pick the analyst for SC-008.
- **At G5 (the code reviewer):** U2, only the version string and the new output lines changed in existing tests.
- **Optional spec wording at the next revision:** the government-side wording (I1), NFR-007's token (I2) and the weekend wording (A1).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, G2 re-approved | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/plan.md` | F-043, PD-16 decided (G3 hash `c316f73c9cb4`) | `e6a384496534` |
| `specs/043-scenario-engine-and-simulation/tasks.md` | F-043 tasks, revised at feedback 1 | `883dd7024729` |
| `specs/043-scenario-engine-and-simulation/data-model.md` | F-043, G3 approved | `9681deeabcc6` |
| `specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml` | 1.1.0, G3 approved | `8e3cba901024` |
| `specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json` | G3 approved | `12e0f498d0ba` |
| `specs/043-scenario-engine-and-simulation/research.md` | G3 approved | `a8682dbe8580` |
| `specs/043-scenario-engine-and-simulation/test-strategy.md` | F-043 | `0ca8a67a8882` |
| `specs/043-scenario-engine-and-simulation/review/tasks-feedback-1.md` | Tasks feedback 1 | `463d29048628` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/approvals/043-scenario-engine-and-simulation/G2.yaml`, `G3.yaml` | 2026-12-01 | read only |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
