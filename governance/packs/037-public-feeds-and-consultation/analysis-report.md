# Specification Analysis Report — F-037 Public Feeds and Consultation Portal Connectors

**Needs input.** No critical finding. Two high findings: one gate condition is still open (OI-04 had to be answered before G4), and one test is planned after the code it tests (T069). Read-only analysis by role B07, 2026-12-08, on branch `sdd/F-037`.

Critical Issues Count: 0

## Artefacts analysed

| Path | SHA-256 (12) |
|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` (G2) | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` (G3) | `148f16e53279` |
| `specs/037-public-feeds-and-consultation/tasks.md` | `c23c5556d4f7` |
| `specs/037-public-feeds-and-consultation/test-strategy.md` | `fdceb8432ba0` |
| `specs/037-public-feeds-and-consultation/data-model.md` (G3) | `341d7dc240bc` |
| `.specify/memory/constitution.md` (1.5.0) | `78ee5719561f` |

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| G1 | Gate condition | HIGH | `governance/approvals/037-public-feeds-and-consultation/G3.yaml` notes ("OI-04 … Answer it before G4"); `tasks.md:193` (H2), `tasks.md:271`; `plan.md:326` | G3 approval says OI-04 (class of the submission receipt identifier) must be answered before G4. **Observed**: `governance/decisions/DECISIONS.md` has no OI-04 entry for F-037, and no F-037 decision record answers it. The tasks keep the restrictive handling (DEC-F037-16), so the build is safe either way, but the G3 condition is not met. | The catalogue owner and compliance owner record a decision on OI-04 (for example `general` for SYS-023, or confirm `public` for sending only) before G4 is approved. Or the G4 approver records in `G4.yaml` that the condition moves to a later gate, with a reason. |
| T1 | Constitution P10 (test first) | HIGH | `tasks.md:178` (T069) vs `tasks.md:74-79` (T022, T023, T026, T027) | T-OFF-01 (both mocks start and every read works with outbound connections refused) is written in Phase 12, after the mocks, start parts and connectors are built. It can never be seen to fail first. Constitution P10 says a test written after its code is a P10 gap that the code gate decides. So this is not a breach to block G4, but it is a planned gap. | Move T069 into Phase 4 before T026 and T027 (it fails until the start parts exist), or record it now in `implementation-notes.md` as a known P10 gap for G5. |
| I1 | Inconsistency (version) | MEDIUM | `plan.md:15, 95, 163, 200, 301`; `data-model.md:75`; `tasks.md:27, 272` | The plan and data model say pack 2.10.0 → **2.11.0**, and the plan's rollback says it "restores pack 2.10.0". **Observed**: the base already holds 2.11.0 (`data/synthetic/config/pack.json:4`, from F-051). T002 applies DEC-F037-10's rule (base minor + 1), so it expects 2.12.0. The tasks follow the plan's rule, not its number. | Keep T002 as written. In T073, list `plan.md` (§Summary, Cross-feature, Rollback) and `data-model.md` §2 as plan documents to update to the real version, so a person re-approves them at G5. |
| I2 | Inconsistency (review ids) | MEDIUM | `plan.md:105, 321` (DEC-F037-11); `quickstart.md` §1; `tasks.md:192, 272` | The plan names review records `GEN-017` and `GEN-009-R7`; F-051 has already used both. H1 tells the person to use the ids from the generation log. | Keep H1. List `plan.md` and `quickstart.md` §1 under "Plan documents updated" in T073. |
| I3 | Inconsistency (counts) | MEDIUM | `data-model.md:128` ("The five `engine` items") vs `data-model.md:105-112` and `plan.md:347` (CR-F037-03): four items | The data model says five engine items, but §2 and CR-F037-03 name four (`718001`, `718002`, `730003`, `740003`). T013 builds four. T-SEED-07 counts seed items only, so the build is not affected, but the approved text disagrees with itself. | The data-model owner corrects "five" to "four" at the G5 re-approval. The implementer records it in `implementation-notes.md`. |
| D1 | Scope (files outside the change requests) | MEDIUM | `tasks.md:79` (T027: `tests/integration/local-start-simulation-failure.test.ts`); `tasks.md:56` (T015: `tests/helpers/pack-version.ts`) | Two edits to files owned by merged features are not listed in the plan's change requests (CR-F037-04, CR-F037-05) or its project structure. Both are mechanical: one port list, and `BASE_PACK_VERSION`, which that file says is the only line to change on a rebase. | Accept as part of CR-F037-04 and CR-F037-05 at G4, or the tech lead adds them to the CR table at G5. |
| H1 | Human dependency | MEDIUM | `tasks.md:192, 197`; T025, T027, T059 | T025, T027 and T059 cannot pass until a person writes the H1 review records. These are the tests that prove the mocks are served by the one start command (P10 "served when started"). If H1 is late, the feature can only stop with a G01 note. | Ask the product owner to plan H1 straight after T016. |
| C1 | Constitution version | MEDIUM | `plan.md:60, 412` (Constitution Check against 1.4.0, `973481983343`) | The constitution is now 1.5.0 (`78ee5719561f`, amended 2026-12-08). It adds P21 (a screen counts as built only when it is seen). F-037 adds no screen, so P21 does not apply and nothing is breached. The plan's Constitution Check has no P21 row. | Add "P21 — not applicable, no screen" when plan documents are re-approved at G5. |
| T2 | P10 (guard tests after code) | LOW | `tasks.md:176-177, 180` (T067, T068, T071) | T-KEY-03, T-SEC-01 and the carried-requirements test are written after the code. They check rules that already hold (no import, not in the deployment, rows exist) and each fails on a planted line. The task rules allow "say so instead of claiming a failure" (`tasks.md:14`). | Record each in `implementation-notes.md` as "checks something already built". |
| U1 | Task ordering | LOW | `tasks.md:107, 111` (T036, T040) | T-OPS-01 lists both ports' `capabilities()`. It is written in US1, but CON-16 only exists from T046. T040 says "T033 to T036 pass for the directory read", which can only be part of T036. | Read T040 as "the CON-15 parts of T036". T046 already says T036 passes in full. |
| F1 | Formatting | LOW | `tasks.md:212` | Two table rows are joined: `… Phases 4 and 11 || US5 | Nothing | …`. | Split the row when the file is next edited. Only the checkbox ticks may change during implement, so leave it for a person. |
| R1 | Registers (glossary) | LOW | `spec.md:415`; P-04 | Directory entry, Directory change, Policy item, Consultation and Submission receipt are not in `glossary.yaml` (it holds placeholders only). The spec proposes them (P-04, due before F-044 specify). | No action for G4. |
| R2 | Contracts lint | LOW | `G3.yaml` notes; `tasks.md:275` | Spectral reported 2 `info-contact` warnings. They were accepted at G3. No task edits a contract. | No action. Add contact objects when the contracts are next edited. |

No duplicated requirements were found. No unresolved placeholders were found (no `NEEDS CLARIFICATION`, `TODO`, `TKTK` or `???` in spec, plan or tasks). The vague words in the spec ("for a while", "a set period", "recently") are given numbers in the plan (DEC-F037-08: breaker 3 failures / 30,000 ms) or are left to F-044 on purpose (US1-5 Proposal).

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
| FR-010 | Yes | T029 | T032, T054 | OI-04 open (G1) |
| FR-011 | Yes | T028, T036 | T030, T039, T046, T053 | |
| FR-012 | Yes | T047, T049, T050 | T032, T051 | |
| FR-013 | Yes | T035, T047 | T037, T051 | |
| FR-014 | Yes | T028, T029 | T031, T040 | |
| FR-015 | Yes | T048 | T052 | |
| FR-016 | Yes | T048 | T052 | |
| FR-017 | Yes | T047, T049 | T051 | |
| FR-018 | Yes | T028, T029 | T031, T032 | |
| FR-019 | Yes | T003, T036, T071 | T038, T040, T070, T073 | |
| FR-020 | Yes | T018, T019 | T022, T023 | |
| FR-021 | Yes | T055 to T058 | T060 to T063 | T064 runs F-043 tests unedited (G3 condition) |
| FR-022 | Yes | T004, T018, T020, T021, T024, T068, T069 | T022, T023, T026, T027 | T069 after its code (T1) |
| FR-023 | Yes | T005, T025, T065 | T006, T022, T023, T066 | |
| FR-024 | Yes | T008, T009 | T013, T014 | |
| FR-025 | Yes | T008, T009 | T013, T014 | |
| FR-026 | Yes | T007, T067 | T012 | |
| FR-027 | Yes | T010 | T011, T015 | |
| NFR-001 | Yes | T028, T068 | T031, T074 | |
| NFR-002 | Yes | T020 | T022, T023, T070 | |
| NFR-003 | Yes | T024, T069 | T027 | |
| NFR-004 | Yes | T010 | T015 | |

Success criteria SC-001 to SC-008 map to test ids in `test-strategy.md` "Success criteria to tests". Every one of those test ids is written by a task (**Observed**: every `T-XXX-nn` in `test-strategy.md` appears in `tasks.md`).

**Requirements without tasks**: none. **Tasks without a requirement**: none.

`python3 governance/scripts/check_traceability.py --feature 037 --stage tasks` (**Observed**): "Requirements without tasks: none. Tasks without trace IDs: none. IDs in tasks not in spec: none. TRACEABILITY PASSED."

## Constitution alignment

No breach. Two rows need attention:

- P10 test first: T069 is a planned gap (T1). T067, T068 and T071 check things already built (T2). The constitution sends P10 gaps to the code gate (G5).
- P21 (new in 1.5.0) does not apply, because F-037 adds no screen (C1).

Other principles agree between plan and tasks (**Inferred** from the plan's Constitution Check and the task list). P5: contracts before code (T003 before any build). P6 and P19: no lodge operation (T036), and the portal refuses the hub identity (T019, T059). P7: one viewer per item (T025, T065). P9: location refused unless Australia (T028). P10 served when started: T024, T025, T059 and T065 reach the system through the start path. P18: mocks before connectors (Phase 4 before Phases 5 to 8).

## Register checks (B07 rule 5)

- Systems and connectors: SYS-006/CON-08, SYS-013/CON-15 and SYS-023/CON-16 are in `integration-catalogue.yaml` (**Observed**, lines 135, 245, 260).
- Controls: every `GTE-*` id in the plan's Constitution Check is in `gate-catalogue.yaml` (**Observed**).
- Direct calls: none planned, and none in the tasks.
- Glossary: R1.

## Metrics

- Total requirements: 31 (FR-001 to FR-027, NFR-001 to NFR-004), plus 8 success criteria
- Total tasks: 75 (T001 to T075), plus 4 human actions (H1 to H4)
- Coverage: 100% (31 of 31 requirements have at least one task)
- Ambiguity count: 0
- Duplication count: 0
- Critical Issues Count: 0
- High: 2 · Medium: 6 · Low: 5

## Next actions

1. **Before G4 is approved**: answer OI-04 (G1), or have the approver record in `G4.yaml` that it moves to a later gate.
2. **Recommended before `/speckit-implement`**: move T069 ahead of T026 and T027 (T1). This is an edit to `tasks.md`, so a person makes it or asks for it.
3. May proceed with I1, I2, I3, D1 and C1 open. Each is fixed by updating plan documents at G5 (T073 lists them).
4. Plan H1 (review records) straight after T016.

Would you like concrete remediation edits for the top 3 issues? None have been applied.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` | G2 | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` | G3 | `148f16e53279` |
| `specs/037-public-feeds-and-consultation/tasks.md` | Draft | `c23c5556d4f7` |
| `specs/037-public-feeds-and-consultation/test-strategy.md` | G3 pack | `fdceb8432ba0` |
| `specs/037-public-feeds-and-consultation/data-model.md` | G3 | `341d7dc240bc` |
| `specs/037-public-feeds-and-consultation/traceability.md` | Draft | `8e564009a407` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/approvals/037-public-feeds-and-consultation/G3.yaml` | 2026-12-08 | — |
| `prompts/analyze-report.md` | Unversioned | — |
