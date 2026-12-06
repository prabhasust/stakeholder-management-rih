# Specification Analysis Report — 017-outlook-mail-and-calendar (run 1)

**Ready for review.** Read-only cross-check of `spec.md`, `plan.md` and `tasks.md` against the constitution (1.4.0), run 2026-12-05 under `/speckit-analyze` (role B07). Re-checked the same day against `tasks.md` as changed by tasks feedback 1 (`review/tasks-feedback-1.md`); the findings table below is run 1's, and "Status after tasks feedback 1" gives each finding's current state. This file is the one place that gives the critical count.

Inputs (**Observed**, SHA-256 first 12; every hash matches what `tasks.md` "Sources used" cites):

| File | SHA-256 (12) |
|---|---|
| `spec.md` | `75e5dc642c22` (= G2 approval record; no task changes it) |
| `plan.md` | `40a907c2a8da` (= G3 approval record) |
| `tasks.md` | `7273f9179dd8` (working tree after tasks feedback 1; 40 tasks; run 1 read `b3693392fe67`) |
| `data-model.md` | `187cf6ed1f49` |
| `test-strategy.md` | `50c90c8fe5e4` |
| `contracts/outlook-ports.md` | `99539f60851a` |
| `.specify/memory/constitution.md` | `973481983343` |

Gate state (**Observed**): `check_gate.py --feature 017 --gate G3` → `GATE CHECK PASSED` (WVR-001 in force); `--gate G2` → `GATE CHECK PASSED`.

Critical Issues Count: 0

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| G1 | Governance / ordering | HIGH | `tasks.md` L20, L75–81 (T002); `governance/approvals/017-…/G2.yaml` (spec.md `75e5dc642c22`); `check_gate.py` chains G0–G3 into every G4 check | T002 edits `spec.md` (G3 approval item 3). That makes **G2** STALE. The implement stage's G4 check also checks G2, so it will fail. AGENTS.md lets work go on only when G3 is STALE for plan documents or G4 is STALE for `tasks.md`; "any other stale approval is still a reason to stop". `tasks.md` L20 says AGENTS.md allows "G2/G3 STALE", which it does not. The builder will stop at T002 or at the next gate check. | The G4 approver decides one of two things. (a) Apply the one-sentence Story 1 s8 change to `spec.md` before G4 and re-approve G2 with it, so T002 only changes `plan.md` and `checklists/spec-changes.md`. (b) Record in the G4 approval that G2 STALE for `spec.md` alone, caused by T002, is accepted until G5. Either way, correct L20 through tasks feedback. |
| I1 | Inconsistency | MEDIUM | `spec.md` US1-s8 (L79); `contracts/outlook-ports.md` `readAttachment` steps 4–5; `plan.md` Access design | The spec says a too-large attachment is refused "and does not ask the mail service for the content", with no condition. The port contract fetches the content when the listed size is within the ceiling, and then refuses it on its decoded size. T002 fixes the text. This finding is open until G1 is settled. | Settle together with G1. |
| I2 | Inconsistency | MEDIUM | `spec.md` FR-006 (L256), US2-s6 (L98), US7-s11 (L217) vs `outlook-ports.md` L48; T005 | The spec says the calendar list of operations names "exactly the operations of FR-006", which are 9. The port and T005 expect 10, adding `answerAddressCheck`. FR-009 implies that operation, and it makes no Outlook call. | Accept at G4 as the plan's reading of FR-009 and record it in the G4 approval, or raise a spec CR to add it to FR-006's list. No task change is needed. |
| I3 | Inconsistency | MEDIUM | `spec.md` FR-010 (L260) vs `outlook-ports.md` L9, L44, L46; `research.md` L57 | FR-010 says "every calendar call and every notification passed to the connector MUST carry the user's opt-in state". But `removeSubscription` and `answerAddressCheck` take none, and `takeNotification` gets the state per entry through the caller's `lookup` (DEC-F017-22). The design was decided (P-06, plan feedback 2 decision 1), but the spec wording was never aligned. | Accept as decided, or reword FR-010 by CR ("every read, subscription set-up or renewal; for notifications, through the caller's lookup"). No task change. |
| U1 | Underspecification / coverage | MEDIUM | `spec.md` FR-019, US7-s5 ("one request from the web app"); `plan.md` §Summary item 4 ("no HTTP route"); T033 / T-RID-01 | The gateways have no HTTP route, so T-RID-01 starts at a gateway call. The web app → backend hop of FR-019 cannot be shown in F-017, yet the spec's coverage table marks IT-47 / SIM-MCK-12 "Covered". | Record FR-019 / US7-s5 as **Partial** in the G5 hand-off, with the web-app hop carried by F-018, which adds the routes. Add a line to T038's hand-off list. |
| C1 | Constitution (condition) | MEDIUM | Constitution P5; `plan.md` Constitution Check P5 "NOT RUN"; T001, T038 | Contract lint (Spectral) is not installed, and `.spectral.yaml` is human-owned. The contracts exist before code and are parsed by T001, so P5's "defined before implementing" holds. Its lint check is still outstanding. Not a violation at G4. | A person runs Spectral, or records the decision not to, by G5 (T038 lists it). |
| C2 | Constitution (condition) | MEDIUM | Constitution P7 (fail closed); `plan.md` DEC-F017-21; T025, T026, T029 | A `removed` change has no privacy marking, and it bypasses the skip carrying `eventRef` and `changeType` only. Every other unmarked entry is skipped. That is a narrow exception to "treat unknown sensitivity as most restrictive", accepted because notifications already carry the same reference. Owner-confirmed per the G3 notes; the security lead's confirmation is open before G5. | The security lead confirms DEC-F017-21 before G5 (T038 lists it). No task change. |
| R1 | Dependency risk | MEDIUM | DEC-F017-14; T004, T011, T016 | F-014 and F-019 run at the same time under DLG-001, from pack 2.5.0. If either merges first, T011's "every other seed differs from base only in `packVersion`" and the 2.6.0 target both move. T004 re-reads the base, which is the right control, but the merge order is a person's call. | Product owner states the merge order of F-014, F-017 and F-019 before implement, or confirms "next minor at merge" (DEC-F017-14). |
| I4 | Inconsistency | LOW | `spec.md` US2-s3, SC-003 ("exactly those three") vs T028 / T-CHG-01 ("exactly those four") | The test adds a deleted event, per DEC-F017-21, so it checks more than the spec asks for. This is not a contradiction. | Optional spec tidy at the next CR; no task change. |
| I5 | Inconsistency | LOW | `spec.md` US4-s13, FR-035 ("the test reads the expected counts from the answer key") vs T010 ("exactly 10 … and 10") | T010 hard-codes 10/10 (DEC-F017-13), while the spec asks for the counts to be read from the answer key. If T004 finds a different engager count, T010 is wrong. | The implementer reads the counts from the answer key (T021) or from T004's recorded value, and notes it in `implementation-notes.md`. |
| I6 | Stale text | LOW | `spec.md` L7 "Status: Draft, for review at G2", L612 "G2: not approved"; `plan.md` L3 "one heading added" | The status lines are out of date. The plan's line is fixed by T002. | Tidy with G1's decision. |
| U2 | Underspecification | LOW | `spec.md` US7-s1 (credential from the local stand-in secret store); FR-017 last sentence; T007 | Neither connector has a credential of its own (the delegated token only), so the "reads from the stand-in store" half of US7-s1 has nothing to read. Only the "no credential in code" scan is tested. | The implementer records in the notes that the stand-in path is vacuous for CON-02 and CON-03. |
| A1 | Ambiguity | LOW | `spec.md` FR-010 "remove it at once"; FR-005, FR-009 "refused … and reported" | "At once" has no measure. "Reported" names no target; the plan reads it as one payload-free diagnostic. | Accept the plan's reading; "at once" = the same call, with no delay or queue. |
| D1 | Duplication | LOW | FR-020 / FR-039 / US4-s25; SC-001 / SC-007 | The class caps are stated three times (connector filter, generator, seed check), and the own-account outcome twice. The overlap is intentional (different enforcement points). | None. |
| T1 | Trace artifact | LOW | `traceability.md` (generated, uncommitted) vs `tasks.md` Coverage table | The generated trace lists only the IDs written on task lines (for example FR-004 without T007). The hand-written table is fuller. | None. `check_traceability.py` is the gate's source. |

## Status after tasks feedback 1

Feedback items are those of `review/tasks-feedback-1.md` (coordinator under DLG-001 and the product owner's batch instruction of 5 Dec 2026).

| ID | Status | How |
|---|---|---|
| G1 | **Resolved** | Item 1: T002 no longer edits `spec.md`; G2 stays valid. The Story 1 s8 wording is recorded by T002 in `implementation-notes.md` as a pending spec change for re-approval at G5. `tasks.md` "Stale approvals" now says only G3 goes STALE, for plan documents. |
| I1 | Open, carried to G5 | The spec text is unchanged during implement. T022 tests the port contract's behaviour (listed-size refusal with no fetch; decoded-size refusal after fetch). The pending spec change closes it at G5 (T038 lists it). |
| I2 | **Resolved** (accepted design) | Item 11: the 10-operation `CalendarPort` is decided; the G4 approval records it. |
| I3 | **Resolved** (accepted design) | Item 11: `removeSubscription` and `answerAddressCheck` carry no opt-in state; the G4 approval records it. |
| U1 | **Resolved** | Item 5: T038 records FR-019 / US7-s5 as Partial, web-app hop carried by F-018; Coverage table row FR-019 says so. |
| C1, C2 | Open, carried to G5 | Unchanged; T038 lists both. |
| R1 | **Resolved** (decided) | Item 10: DEC-F017-14 "next minor at merge"; T016 re-runs T004's base reads first, and T011 reads the refreshed values. |
| I4, A1, D1, T1 | Open, no task change | Unchanged. |
| I5 | **Resolved** | Item 7: T010 reads the counts from T004's recorded value or the answer-key summary; T020 checks the summary against the seeds. |
| I6 | Open (spec part) | The plan line is fixed by T002. The spec status lines wait for the G5 spec re-approval. |
| U2 | **Resolved** | T007 now records that the stand-in credential path is vacuous for CON-02 and CON-03. |

Other changes from the feedback, none of which opens a finding: T022 and T025 lose `[P]` and run in order (item 2); T023 and T026 add a `health()` stub returning `unavailable` (item 3), and T026 stubs the six change and subscription operations so `CalendarPort` type-checks (Assumption A-T4, most restrictive option); T001 may fix only parse errors and stops on any other contract change (item 4); scenario IDs US7-s1, s2, s3, s4, s8 and s9 are cited (item 6); T012 adds the OM-04 refusal and T014 the OM-07 grant and refusal (item 8); T003 refreshes `test-strategy.md`'s `spec.md` row (item 9); P-T1 stays a Proposal for the architect before G5 (item 12). **Observed** after the changes: `check_traceability.py --feature 017 --stage tasks` → `TRACEABILITY PASSED`; 40 tasks.

## Coverage summary

All 39 FRs, 4 NFRs and 13 SCs have at least one task. SCs map through `test-strategy.md` "Success criteria to tests" to test IDs, all of which appear in tasks. **Observed**: every `T-…` id in `test-strategy.md` (76 ids) appears in `tasks.md`; T-FLT-02 to T-FLT-04 appear through the range "T-FLT-01 to T-FLT-05".

| Requirement | Has task? | Test tasks | Build / other tasks | Notes |
|---|---|---|---|---|
| FR-001 | Yes | T022 | T023, T024 | |
| FR-002 | Yes | T005, T022 | T008, T023 | |
| FR-003 | Yes | T006, T022 | T009, T023 | |
| FR-004 | Yes | T007, T022 | T023; T002 (pending spec change) | I1 |
| FR-005 | Yes | T025 | T026, T027 | |
| FR-006 | Yes | T005, T025, T028 | T008, T026, T029 | I2 |
| FR-007 | Yes | T006, T025 | T009, T026 | |
| FR-008 | Yes | T025, T028 | T026 | C2 |
| FR-009 | Yes | T028 | T029, T030; T003 | |
| FR-010 | Yes | T028 | T030; T003 | I3 |
| FR-011 | Yes | T005, T033 | T008, T036 | |
| FR-012 | Yes | T028, T031 | T032 | |
| FR-013 | Yes | T022, T025, T028, T031 | T023, T026, T029, T032 | |
| FR-014 | Yes | T033 (docs check) | T037 | |
| FR-015 | Yes | T001, T006 | T009 | |
| FR-016 | Yes | T031, T033 | T038 (sandbox, a person) | |
| FR-017, FR-018 | Yes | T007 | T009 | U2 |
| FR-019 | Yes | T033 | T036; T038 | Partial: web-app hop carried by F-018 (U1) |
| FR-020 | Yes | T033 | T036 | |
| FR-021 | Yes | T012, T022 | T017, T018, T023 | |
| FR-022 | Yes | T012 | T017 | |
| FR-023 | Yes | T033 | T036 | |
| FR-024 | Yes | T034 | T035 | |
| FR-025, FR-026 | Yes | T012, T014 | T017, T018 | |
| FR-027 | Yes | T012 | T017, T018 | |
| FR-028 | Yes | T012, T014 | T017, T018, T019 | |
| FR-029, FR-030 | Yes | T013 | T017, T018 | |
| FR-031 | Yes | T010 | T015 | |
| FR-032 | Yes | T010, T011 | T015, T016; T004, T040 | R1 |
| FR-033 | Yes | T010, T022, T025, T028 | T015 | |
| FR-034, FR-036, FR-038, FR-039 | Yes | T010 | T015 | |
| FR-035 | Yes | T010, T020 | T015, T021 | I5 |
| FR-037 | Yes | T020 | T021 | |
| NFR-001 | Yes | T007, T013 | T009, T017, T018, T023, T026; T039 | |
| NFR-002 | Yes | T033 | T036; T039 | Headroom is F-036's (Q8) |
| NFR-003 | Yes | T034 | T004, T039 | |
| NFR-004 | Yes | T007 | T009; T038, T039 | Residency OI-03 |
| SC-001 to SC-013 | Yes | through `test-strategy.md` "Success criteria to tests" | — | |

**Constitution alignment issues**: none is a violation. Two conditions: C1 (P5 lint) and C2 (P7 `removed` bypass). Both are carried in the plan's Constitution Check with owners and a G5 deadline.

**Unmapped tasks**: none. T001 to T004 map to FR-015, FR-004, FR-009/FR-010 and FR-032; T037 to T040 map to FR-014, FR-016, NFRs and FR-032.

## Metrics

- Total requirements: 56 (39 FR, 4 NFR, 13 SC)
- Total tasks: 40 (plan cap: 40)
- Coverage: 100% (56 of 56 with at least one task)
- Ambiguity count: 1
- Duplication count: 1
- Severity totals, run 1: HIGH 1, MEDIUM 7, LOW 7. Still open after tasks feedback 1: HIGH 0, MEDIUM 3 (I1, C1, C2), LOW 5 (I4, I6, A1, D1, T1). No CRITICAL finding in either.

## Next actions

- No CRITICAL or HIGH finding is open. G4 is not blocked by this analysis.
- **Record in the G4 approval**: I2 and I3 as decided design (feedback item 11).
- **Carry to G5**: I1 and I6 (the pending spec change, re-approval of `spec.md`), C1, C2, DEC-F017-23, plus the T038 hand-off list.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/plan.md` | G3-approved | `40a907c2a8da` |
| `specs/017-outlook-mail-and-calendar/tasks.md` | tasks stage, after tasks feedback 1 | `7273f9179dd8` |
| `specs/017-outlook-mail-and-calendar/review/tasks-feedback-1.md` | tasks feedback 1, 2026-12-05 | `21e4b1ab5a31` |
| `specs/017-outlook-mail-and-calendar/data-model.md` | G3-approved | `187cf6ed1f49` |
| `specs/017-outlook-mail-and-calendar/test-strategy.md` | G3 | `50c90c8fe5e4` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md` | G3-approved 1.0.0 | `99539f60851a` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/approvals/017-outlook-mail-and-calendar/G3.yaml` | 2026-12-05 | read only |
| `governance/approvals/017-outlook-mail-and-calendar/G2.yaml` | 2026-12-05 | read only |
| `prompts/analyze-report.md` | Unversioned | read only |
