# Specification Analysis Report — 006-access-model

**Blocked.** One CRITICAL finding: the constitution in force on this branch (1.1.1) does not allow a design the plan and tasks build. Until a person resolves it, G4 cannot pass.

Stage: analyze (B07, read-only). Date: 2026-12-03. Prepared by the agent for human review. `spec.md`, `plan.md` and `tasks.md` were not changed.

## Checks run (Observed, this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 006 --gate G3` | GATE CHECK PASSED (WVR-001 note) |
| `check_gate.py --baseline` | GATE CHECK PASSED |
| `check_traceability.py --feature 006 --stage tasks` | TRACEABILITY PASSED: no requirement without a task, no task without a trace ID, no ID that is missing from the spec |
| SHA-256 of the 13 sources in the tasks.md "Sources used" table | All match the current files |
| Plan Constitution Check controls against `governance/gates/gate-catalogue.yaml` | All 24 controls exist |
| SYS-001, SYS-006, CON-01, CON-08, CON-12, CON-13 against `integration-catalogue.yaml` | All exist |
| Business terms against `governance/harness/glossary.yaml` | Not possible: the glossary holds only template entries (see L3) |
| `.specify/scripts/bash/check-prerequisites.sh` | **Not run**: the command needed an approval. The feature folder came from `.specify/feature.json` and the user input |
| Spectral lint of contracts | Not run (G3 decision 6) |

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| C1 | Constitution | CRITICAL | `plan.md` L18, L73 (P6 row), L378 (DEC-F006-20); `data-model.md` AM-13, RS-17; `tasks.md` T002, T010, T011, T019, T020, T021, T039, T048, T049, T064, T067, T074, T076, T081, T103 | The constitution on this branch is **1.1.1** (`189269216006`). It is the version G1 approved (`governance/approvals/project/G1.yaml`, same hash). Its **P6** says: "Where a user is present, reads and writes act as that signed-in user and never as an identity with broader access." The plan and tasks build two exceptions. (1) The backend service identity writes every access-log entry while a user is present; the user holds no create right on that log. (2) The same identity runs count-only queries across every scope and level, which the acting administrator cannot see. G3 decision 1 accepts both "under constitution 1.2.0". **Observed**: 1.2.0, which adds exactly this exception to P6, exists only on branch `sdd/R-F-008` and is marked "Proposal for G1 review. This draft does not constitute approval." It is not on `main` or `sdd/F-006`. T002 and T103 tell the implementer to mark P6 PASS by citing the G3 decision rather than the constitution's text. That reinterprets a MUST, which this stage cannot accept. | **Human decision, not an artifact edit.** Preferred: approve constitution 1.2.0 at G1 (R-F-008), merge it to `main`, and bring it onto `sdd/F-006` before G4. T002 and T103 then cite 1.2.0 P6 and need no other change. Alternative: redesign so every write acts as the user. That breaks FR-015 for a user with no role (plan "Simplicity check"), so it would also need a spec change. The agent does not choose between them. |
| H1 | Inconsistency (baseline) | HIGH | `plan.md` L18 ("five security events"), L304; `data-model.md` AM-16; `tasks.md` T013, T066, T109; `spec.md` FR-031, FR-034, FR-035, SC-016 | The plan and tasks send a security event of type `access.repair`. SIM v1.5 §5.2 (`integration-simulation-spec.md` L374) lists ten event types, and `access.repair` is not one of them. FR-035 says the SIM 5.2 format is not extended, and SC-016 counts "the four events". The spec's FR-031 says only "MUST raise a security event"; the type name comes from the plan. A lower artifact (the plan) extends an approved baseline. | Send the repair as the SIM type `admin.action`, with `repair=` in `detail`. `repair` is already on the detail allow-list (T009). Change the plan, data-model AM-16, T013 and T066 to match. If a new type is wanted instead, raise G02 against SIM §5.2. |
| H2 | Coverage gap | HIGH | `spec.md` FR-009 ("the record's platform owner MUST be that team"); `tasks.md` T055, T069, T078, T107 | No design element, task or test covers the FR-009 clause that each record's platform owner is the owning team for its (scope, level). T055 checks only that the **settings** hold one owning group per pair. The platform match check (FR-037; T069, T078) and the sandbox hand-off (T107) never compare record ownership. In Dataverse that ownership is the mechanism that enforces scope and clearance, so this is a security attribute with no carrier. | Add a record-owner item to T107 and to the `--mode sandbox` checks of `check-platform-match.ts` (T078). In simulated mode, have the records mock expose an owner team per record and assert it in T055. Or, if the DEC-F005-02 feature carries this, name that feature as the carrier in T111. |
| H3 | Approved artifact change | HIGH | `tasks.md` T002, T073; `plan.md` L93, L368 (DEC-F006-10) | T073 edits `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json`, which is F-004's merged contract. The plan calls this "a change request on F-004's contract for the architect at G3", and the DEC-F006-10 row still says "F-004 change request still for the architect at G3". The G3 notes record six decisions and none of them names DEC-F006-10 or the F-004 change. T002 states it "was approved with the plan at G3"; that is an inference, not a recorded decision. Under A1, changing an approved artifact or public interface is a stop condition. Without an explicit record, the implementer may have to stop at T073. | In the G4 approval notes, state that the additive optional property `identity.repairAdministratorGroupId` (the F-004 change request, ADR-001) is approved. The overage change request (plan L93 (c), no code in F-006) can be confirmed in the same line. |
| M1 | Underspecification | MEDIUM | `spec.md` FR-036; `tasks.md` T092, T097 | "Ending an elevation early is allowed only to the roles F-008 names." F-008's files are not on this branch (A-10), so T092 must assert a role rule that names no roles, and the test cannot be written with a concrete expected value. | T097 records the end-early rule as "pending F-008, no role allowed until F-008 names them" (fail closed), and T092 asserts that. Or name the roles from the F-008 feedback text. |
| M2 | Ambiguity | MEDIUM | `data-model.md` §10 L193; `tasks.md` T024; `spec.md` Story 5 scenario 1 | The size of the seeded hub user set is unclear. It is given as "43 `hub_user_active` plus the `no_hub_group` account and the board report readers", but SIM §6.2's 39 already counts 2 board report readers, and Story 1 scenario 1 says they hold a hub group. It is not stated whether those 2 are inside the 43, so T024's expected count is undetermined. | State in T024 the exact expected number of entries in `seeded-hub-users.json` and whether the board report readers are among the 43. |
| M3 | Constitution (P10 evidence) | MEDIUM | `tasks.md` T100 | T100 says "observe it pass". The offline test is never seen to fail, and P10 says a test never seen to fail is a P10 gap to report, not a pass. This is not a breach, because the code-gate route exists, but the gap is built into the task. | Have T100 first run with a fixture that makes one outbound call and see it fail, then run the real suites. |
| M4 | Coverage gap | MEDIUM | `spec.md` SC-016 (last clause), Story 6 scenario 5; `tasks.md` T094, T111 | SC-016 says the FR-033 role identifiers are "the only ones in the pack, F-008 and the answer key". T094 checks the pack, answer key, settings and seeded users. The F-008 part has no task, and T111's list of items left to others does not mention it. | Add "F-008 uses `role-identifiers.json` and drops its placeholders" to T111, with F-008 as carrier. |
| L1 | Inconsistency | LOW | `spec.md` Story 1 scenario 16 (10 reasons); `data-model.md` L18; `tasks.md` T006, T027, T099 (11 reasons) | The data model adds the reason `not_found` (same receipt as `out_of_scope`), so the tasks test 11 reasons where the spec lists 10. The 11 are a superset, so nothing is lost. | Note in T099 that the 11th reason is `not_found` (R-13). Correct the spec at its next change. |
| L2 | Terminology drift | LOW | `spec.md` SC-016 "four events"; `plan.md` L18 "five security events" | The event count differs between the spec and the plan. It follows from H1. | Resolved by H1. |
| L3 | Register | LOW | `governance/harness/glossary.yaml` | The glossary holds only template entries (`<Stakeholder>`, `<Interaction>`, `interaction_status`), so B07 rule 5's term check cannot run. The new terms (column profile, owning team, clearance, access receipt, ring-fenced scope) are in no register. This was already true before this feature, and the file is human-owned. | The glossary owner fills it in. This does not block F-006. |
| L4 | Underspecified test | LOW | `spec.md` FR-037; `tasks.md` T069 | FR-037 compares business units and teams, column security profiles (hidden fields and profile holders) and the Conditional Access policy. T069 plants only one difference, an owning team. | Have T069 also plant a hidden-field or profile-holder difference. |
| L5 | Sources | LOW | `spec.md` "Sources used" | `review/spec-feedback-2.md` is not listed. This is already acknowledged as G2 carry-in 1e (plan L395). | Fix at the next spec change. |

## Coverage summary

All 40 requirements (FR-001 to FR-038, NFR-001, NFR-002) have at least one task, and each has a test task with a lower number than its build task. This was checked against the `tasks.md` "Coverage" table and confirmed by `check_traceability.py`.

| Requirement | Has task? | Test tasks | Notes |
|---|---|---|---|
| FR-001 | Yes | T006, T008, T039 | |
| FR-002 | Yes | T008, T039 | |
| FR-003 | Yes | T005, T036, T040, T042, T099 | |
| FR-004 | Yes | T006, T036, T040, T084 | |
| FR-005 | Yes | T025, T036, T041 | |
| FR-006 | Yes | T036, T040, T041 | |
| FR-007 | Yes | T037, T039 | |
| FR-008 | Yes | T050, T051, T052, T055 | |
| FR-009 | Partly | T007, T050, T051, T052 | Record platform owner clause not covered (H2) |
| FR-010 | Yes | T007, T008, T053 | |
| FR-011 | Yes | T004, T090, T091, T092 | |
| FR-012 | Yes | T005, T007, T038, T060, T062, T065, T067 | |
| FR-013 | Yes | T061, T064, T068 | |
| FR-014 | Yes | T050, T061, T064, T068 | |
| FR-015 | Yes | T009–T012, T039, T080 | Rests on C1 (service identity writer) |
| FR-016 | Yes | T079, T080 | |
| FR-017 | Yes | T005, T009–T012, T014, T066, T080–T083, T102 | |
| FR-018 | Yes | T012, T083, T084 | |
| FR-019 | Yes | T024, T026 | Expected count ambiguous (M2) |
| FR-020 | Yes | T024, T025 | |
| FR-021 | Yes | T027 | |
| FR-022 | Yes | T027, T055 | |
| FR-023 | Yes | T028 | |
| FR-024 | Yes | T028 | |
| FR-025 | Yes | T090 | |
| FR-026 | Yes | T056, T064, T093 | |
| FR-027 | Yes | T092 | |
| FR-028 | Yes | T007, T008, T038, T060, T063, T066 | T073 edits F-004's contract (H3) |
| FR-029 | Yes | T054 | |
| FR-030 | Yes | T083 | |
| FR-031 | Yes | T060, T065, T066 | Event type for repair (H1) |
| FR-032 | Yes | T008, T038, T039, T042, T067 | |
| FR-033 | Yes | T005, T006, T094 | F-008 part not carried (M4) |
| FR-034 | Yes | T013, T085 | `access.repair` type (H1) |
| FR-035 | Yes | T012, T013, T080, T085, T094 | |
| FR-036 | Yes | T092 | End-early roles undefined (M1) |
| FR-037 | Yes | T069 | Sandbox part is T107, run by a person |
| FR-038 | Yes | T006, T012, T085 | |
| NFR-001 | Yes | T100 | Never seen to fail (M3) |
| NFR-002 | Yes | T027, T099 | |

Success criteria SC-001 to SC-019 each map to a test task (`tasks.md` L329). SC-019 is a sandbox result and stays "not run" until a person runs it (T107).

**Requirements without tasks**: none. **Unmapped tasks**: none.

## Constitution alignment issues

- **P6 (CRITICAL, C1)**: see the findings table.
- **P7**: the plan reads it as "partly" (simulated early warning only, DEC-F006-17). Plan feedback 1, item 14 accepted this as a condition. It is not a breach.
- **P10**: T100 (M3) carries a gap that will be reported at the code gate. It is not a breach.
- All other principles: no conflict found.

## Metrics

- Total requirements: 40 (38 FR, 2 NFR); success criteria: 19
- Total tasks: 114 (T001 to T114)
- Coverage (requirements with at least one task): 100% (40 of 40). One requirement (FR-009) is only partly covered (H2).
- Ambiguity count: 2 (M1, M2)
- Duplication count: 0
- Critical Issues Count: 1

## Next actions

1. **C1 blocks G4.** A person decides: approve constitution 1.2.0 at G1 and bring it onto this branch, or change the design. Do not run `/speckit-implement` until then.
2. Resolve H1 to H3 before implement. H1 and H2 are small edits to the plan and tasks. H3 needs one line in the G4 approval notes.
3. M1 to M4 and L1 to L5 can be fixed in the same pass or carried as notes.
4. Suggested command after the fixes: re-run `/speckit-analyze` for F-006.

Would you like me to suggest concrete remediation edits for the top 4 issues (C1, H1, H2, H3)? None will be applied without your approval.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2, sentences re-approved at G3 | `96fd3dc3aafd` |
| `specs/006-access-model/plan.md` | G3-approved | `8fd7005c7514` |
| `specs/006-access-model/tasks.md` | Draft for G4 | `4dc7f3faa7c0` |
| `specs/006-access-model/data-model.md` | G3-approved | `e993bc7b2b57` |
| `.specify/memory/constitution.md` | 1.1.1 (G1-approved) | `189269216006` |
| `governance/approvals/006-access-model/G3.yaml` | 2026-12-03 | `fa2f1ca6e0b7` |
| `governance/approvals/project/G1.yaml` | 2026-12-02 | not hashed (read only for the constitution hash) |
| `governance/baseline/integration-simulation-spec.md` | SIM v1.5 (manifest checked) | per manifest |
| `sdd/R-F-008:.specify/memory/constitution.md` | 1.2.0 proposal (read through `git show`, not in force here) | not hashed |
| `prompts/analyze-report.md` | Unversioned | not hashed |
