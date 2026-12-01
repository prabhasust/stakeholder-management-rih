Ready for review

# Specification Analysis Report — F-012 Background Service and Scheduled Work

Stage: analyze (role B07), re-run after tasks feedback 1. Read-only for `spec.md`; `tasks.md`, `plan.md`, `data-model.md` and `test-strategy.md` were edited only as tasks feedback 1 instructed.
Date: 2026-12-01.
G3 check: `check_gate.py --feature 012 --gate G3` → **STALE for `plan.md` and `data-model.md`** (**Observed**). Expected: tasks feedback 1 told the author to change the plan's OI-01 line and add the `CallerVerifier` `kind` field to the data model. A person re-approves them with G4 (AGENTS.md, stale approvals during implement and converge). `test-strategy.md` also changed (TS-03, TS-39) and is listed with them.
Traceability: `check_traceability.py --feature 012` → **TRACEABILITY PASSED**; requirements without tasks: none; tasks without trace IDs: none (**Observed**).
OI-01 (**Observed**): `bdacbb6` is an ancestor of `HEAD`, and SYS-011 in `governance/semantics/integration-catalogue.yaml` lists `data_classes: ["general", "security"]`.

Critical Issues Count: 0

## Findings

Findings from the first analysis, with their state now.

| ID | Severity | State | What was done |
|----|----------|-------|---------------|
| C1 | CRITICAL | **Cleared** | A person merged the base branch before this gate (feedback, OI-01). The plan's OI-01 line (plan.md lines 77, 287, 348–349) and `tasks.md` line 5 and T008 now say T008 only confirms the merge; T008 does not rebase, and stops with a G01 note if `bdacbb6` is not an ancestor. |
| H1 | HIGH | **Cleared** | T009 adds the `kind` field to the `CallerVerifier` port and `data-model.md` has "Caller verifier port" with `verifierKind`. T007 tests the stand-in reports `kind: mock-token`. T055 has the unset-profile refusal cases (1a) and the `kind` case (3a). T062 reads `kind` at start-up. TS-39 in `test-strategy.md` matches. |
| H2 | HIGH | **Cleared in tasks; condition for G4** | T095 records that no business job may use hold-aside until DEC-F012-02 closes at F-011 G3. The same condition is in the G4 pack for the approver. P20 itself stays Open, as the plan says. |
| M1 | MEDIUM | **Cleared** | T001 parses the four contract files offline, records `spectral: not run`, and downloads nothing. A person or the pipeline runs Spectral before G5. |
| M2 | MEDIUM | **Cleared** | T061 now says the held-aside operations are added by T077. |
| M3 | MEDIUM | **Cleared** | The plan's item is cited as "plan OI-02" in tasks.md lines 5, T090 and T095. |
| M4 | MEDIUM | **Cleared** | The threat-model privacy threats are cited as `TM P-0n` in T006, T070, T078 and T093. T015 cites spec P-02. |
| M5 | MEDIUM | **Cleared** | T085 names the expected gaps: readiness `circuit-open` for CON-13, and payload-free logs through the T083 helper. T051 builds the shared request identifier; T085 only asserts it. Anything else is written to `implementation-notes.md`. |
| M6 | MEDIUM | **Cleared** | T008 no longer rebases, so a dirty tree does not matter to it. |
| L1 | LOW | **Cleared** | "T092 to T098". |
| L2 | LOW | **Cleared** | T015 cites spec P-02. |
| L3 | LOW | **Cleared** | `BRU-12` in T078 and T081. |
| L4 | LOW | **Cleared** | T050 and TS-03 name the reason by caller kind (see Reviewer note 1). |
| L5 | LOW | **Cleared** | T050 and T061 name `JOB_CONTROL_RATE_LIMIT_PER_MINUTE`. T061 adds it to `settings.ts`. |
| L6 | LOW | **Cleared** | T047, T063, T083 and T085 each say to run the test and record the failing run in `implementation-notes.md` before the code. |
| L7 | LOW | **Cleared** | T047 times the mock start; T086 cites it. |
| L8 | LOW | **Cleared with a note** | T088 cites GTE-A11Y-01 and P13, T089 cites the plan's cost, run and support section. `check_traceability.py` needs a spec ID on every task and on NFR-INT-09, so T088 also carries FR-001 and T089 keeps NFR-INT-09 (Reviewer note 2). |
| L9 | LOW | **Cleared** | "Sources used" in `tasks.md` gives 12-character hashes. |
| R1 | LOW | **Open, decision for the approver** | The data model did not map the three refusal reasons to caller kinds. The mapping in T050 is a **Proposal** (Reviewer note 1). |

## Coverage summary

All 31 requirement keys have at least one build task and one test task. **Observed** from the tasks coverage table and `check_traceability.py`. FR-002 now also lists T009 and T007, for the `kind` field.

| Requirement | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T009, T042, T045, T060, T062; T042, T048 | |
| FR-002 | Yes | T009, T010, T058, T059, T061–T063; T005, T007, T048–T050, T054, T055 | Start-up refusal with unset profile and `kind` now tested (T055) |
| FR-003 | Yes | T060; T052 | |
| FR-004 | Yes | T011, T060, T061, T083, T085; T003, T006, T048, T051, T053, T056 | |
| FR-005 | Yes | T011, T074, T076, T077; T066, T070, T071 | Alert to SYS-011: catalogue lists `general` here (OI-01 closed) |
| FR-006 | Yes | T072, T073, T075; T065, T067–T069, T071 | Restart evidence Inferred (DEC-F012-02) |
| FR-007 | Yes | T081, T083; T078, T079 | Stand-in F-004 |
| FR-008 | Yes | T043, T044, T082; T036, T037, T080 | |
| FR-009 | Yes | T044; T038, T039 | Job-over-flow rule by reviewer (TS-28, T091) |
| FR-010 | Yes | T043, T044; T033, T034, T040 | |
| FR-011 | Yes | T029, T046, T091; T023 | |
| FR-012 | Yes | T045; T035 | Real limit in sandbox (person) |
| FR-013 | Yes | T044, T045; T027, T037, T040, T042 | Sandbox run (TS-26) by a person, T090 |
| FR-014 | Yes | T028, T030, T031; T024–T026 | |
| FR-015 | Yes | T031, T032; T023, T027 | |
| FR-016 | Yes | T047, T064; T047, T057 | |
| FR-017 | Yes | T018, T019, T022; T014, T015, T026 | |
| FR-018 | Yes | T020, T022; T016 | |
| FR-019 | Yes | T021; T017 | |
| NFR-001 | Yes | T081; T079 | |
| NFR-002 | Yes | T074; T066, T071 | |
| NFR-003 | Yes | T045; T035 | |
| NFR-004 | Yes | T018, T090; T015 | |
| SC-001 | Yes | T060, T061; T048, T049 | |
| SC-002 | Yes | T072, T074, T075; T065, T066, T069, T071 | |
| SC-003 | Yes | T081; T079 | Full IT-127 at F-036 |
| SC-004 | Yes | T044; T038, T040 | |
| SC-005 | Yes | T045, T090; T035 | Evidence is sandbox (person) |
| SC-006 | Yes | T047; T047 | |
| SC-007 | Yes | T018, T019, T021; T015, T017 | |
| SC-008 | Yes | T059, T076; T050, T055, T070 | Stand-ins F-006, F-008 |

Requirements without tasks: none.

**Unmapped tasks**: none (every task carries a trace ID). Out-of-scope baseline IDs are recorded by T097 with their carrying feature.

## Constitution alignment

- No MUST principle is breached by the tasks within F-012's scope (**Inferred**).
- P5 (plan OI-02), P11 (durable restart) and P20 (held-aside copy) stay **Open**, as the plan states. P20 is carried to G4 as a condition: no business job uses hold-aside until DEC-F012-02 closes.
- P10 (test first): met. The four tasks that wrote test and code together now record the failing run first (T047, T063, T083, T085).

## Reviewer notes

1. **Refusal reasons by caller kind (T050, TS-03, `data-model.md`).** The approved documents list three reasons (`unauthenticated`, `caller-kind-not-allowed`, `not-hub-administrator`) without saying which caller kind gets which. **PROPOSAL**: under rule `client`, scenario-engine and test-runner get `caller-kind-not-allowed`; hub-user and ust-support, a signed-in person without the administrator role, get `not-hub-administrator`; no valid token gets `unauthenticated`. The read operations refuse hub-user with `caller-kind-not-allowed`, as the contract says. If you want another split, change the T050 line and the data-model paragraph; no contract change is needed because the contract's 403 lists all the reasons.
2. **Trace IDs on T088 and T089.** The review asked for GTE-A11Y-01 / P13 and the plan section instead of NFR-004 and NFR-INT-09. The traceability script needs a requirement ID on each task and a task for NFR-INT-09, so T088 also cites FR-001 and T089 keeps NFR-INT-09. The right citations are listed first in each line.

## Metrics

- Total requirements: 31 (19 FR, 4 NFR, 8 SC)
- Total tasks: 98
- Coverage: 100% (31/31 with ≥ 1 task)
- Ambiguity count: 1 (R1)
- Duplication count: 0
- Critical issues count: 0

Critical Issues Count: 0

## Next actions

1. A person reads the G4 pack, decides Reviewer note 1, and re-approves the stale plan documents with G4 (`plan.md`, `data-model.md`, `test-strategy.md`).
2. Approve G4 with the P20 condition: no business job uses hold-aside until DEC-F012-02 closes at F-011 G3.
3. A person or the pipeline runs the full contract check (Spectral) before G5; the tasks record `spectral: not run`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2/G3-approved | `c5c7fc6d6cfa` |
| `specs/012-background-service-and-scheduled/plan.md` | G3, OI-01 line updated | `886534b096d6` |
| `specs/012-background-service-and-scheduled/tasks.md` | tasks stage, after feedback 1 | `c0d211e3b59c` |
| `specs/012-background-service-and-scheduled/test-strategy.md` | G3, TS-03 and TS-39 updated | `f14ef5176d45` |
| `specs/012-background-service-and-scheduled/data-model.md` | G3, `kind` field added | `f840c876b701` |
| `governance/approvals/012-background-service-and-scheduled/G3.yaml` | 2026-12-01 | `d8c7a6198c5a` |
| `specs/012-background-service-and-scheduled/review/tasks-feedback-1.md` | feedback 1 | `b2ee71efa4be` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/semantics/integration-catalogue.yaml` (SYS-011 entry) | 2.7.0, in this branch after the base-branch merge (spec cites `54fc883f1800` before it) | `f6ac116901df` |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
