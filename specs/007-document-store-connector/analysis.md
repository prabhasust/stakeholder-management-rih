# Specification Analysis Report — F-007 Document Store Connector

**Blocked.** One CRITICAL finding (C1) blocks G4 until a person decides it. Everything else can be fixed or accepted by the approver.

- Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`; none of them was changed).
- Gate check: `check_gate.py --feature 007 --gate G3` **Observed** PASSED (WVR-001 in force). `--gate G2` **Observed** PASSED. The stop note `governance/stops/2026-12-03-007-document-store-connector-checklist-g2-stale.md` (G2 STALE) no longer applies.
- Artifacts analysed: `spec.md` `2ec56454077b`, `plan.md` `849d921116c0`, `tasks.md` `4b6765edb57c`, `test-strategy.md` `017662c9ee2b`, `.specify/memory/constitution.md` 1.1.1, plus the ADRs and the baseline lines cited below.
- `.specify/scripts/bash/check-prerequisites.sh` was **not run**. It is not executable (exit 126), so the feature folder was resolved from the known path. No `before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution / baseline conflict | CRITICAL | spec.md FR-001, FR-006, FR-008, Clarifications D3; plan.md Constitution Check P6 row and "no waiver needed"; ADR-003; tasks T053, T058, T062, T064, T078 | A cross-scope move is requested by a signed-in user, but the old item is removed under the **service** identity (`Sites.Selected` write on the whole hub site). That identity can see more than the user. **Source** conflicts: constitution P6 ("Where a user is present, reads and writes act as that signed-in user and never as an identity with broader access"); NFR-SEC-A11 v1.5 ("on behalf of the signed-in user wherever a user is present, never with an identity that can see more than that user"); SIM-CON-06 v1.5; SIM v1.5 §3.2, which lists "CON-05 SharePoint (folder set-up only)"; and `integration-catalogue.yaml` SYS-004 `acts_as: "signed-in user; service for folder set-up"`. ADR-003 cites SIM §3.2 as a driver but does not mention its "(folder set-up only)" limit. The plan marks P6 as a "Condition" (permissions only), not as an exception, and requests no waiver. | Do not choose here (A4 rule 4). A person (G1 owners for the constitution; product owner, architect and security lead for the design) decides one of: (a) a waiver under constitution Part C.5 with an owner, the compensating controls (delete guard, one-site `Sites.Selected`, DS-06, T-MOV-11, T-ID-03) and an expiry, plus a baseline change request for SIM §3.2 and SYS-004 `acts_as` (both human-owned); (b) a redesign in which no user-present step runs as the service; or (c) a recorded G1 interpretation that this removal is outside P6. Then update the plan's P6 row and ADR-003 and re-approve G3. Raise it with G02. |
| H1 | Inconsistency | HIGH | spec.md FR-011 vs FR-001, FR-006, FR-008, Story 7 scenario 7; spec "Integration touchpoints" SYS-004 row; ADR-003 | FR-011 says the connector specification states "the service permission for folder set-up only". FR-001/006/008 and Story 7 s7 say the service permission covers folder set-up **and** the cross-scope removal. FR-011 was not updated after D3. T076 follows Story 7 s7. The touchpoints row also omits the removal. | After C1 is decided, change FR-011 and the touchpoints row so they match the outcome. That is a spec change for the G2/G3 approver. |
| H2 | Underspecification | HIGH | spec.md FR-034, Story 7 s13; plan.md requirement map (FR-034 → "connector specification §10; CON-12 audit read"); tasks T071, T075; test-strategy T-AUDIT-01 | T-AUDIT-01 expects CON-12's audit read (SYS-010 mock, F-008) to return an event carrying the request id of a read made through CON-05 against the **documents** mock (SYS-004). No plan element, mock specification or task gets an audit event from the documents mock into the audit and labels mock. `mock-specification.md` does not mention audit. T075 says "fix the gateway wiring if T071 fails", which is not a design. As written, T071 cannot pass in simulated mode. | Before G4, state the mechanism in the plan or mock specification (for example, the SYS-010 audit mock reads the documents mock's request log, or both share an audit event sink from F-008). Or narrow T-AUDIT-01 to what simulated mode can show (the request id in the documents mock log; no CON-05 log operation) and move the cross-system evidence to the sandbox hand-off (T088). |
| H3 | Plan/tasks timing conflict | HIGH | plan.md Constitution Check P5 ("a named gap for a person to close before G3 is approved or by G4"); tasks.md "Required task types" row 1, "Expected open results", T088 | The plan says contract lint (Spectral) closes **by G4**. Tasks leave it open through the whole implement stage and hand it to a person only at T088. The G3 note says "Spectral lint stays not run", without a deadline. **Not rated CRITICAL**: no task changes a design element, and the action belongs to a person (`.spectral.yaml` is human-owned). | Before approving G4, the approver either runs Spectral on the three contract files and records the result, or records a decision moving the P5 deadline to G5. |
| M1 | Inconsistency / fragile number | MEDIUM | spec.md Story 4 s15 ("24 in this checkout, Observed"); plan.md Summary, Rollback; tasks T019, T027, T087; test-strategy T-SEED-06 | "24 seeds" was observed before F-008 merged. F-008 merges first (DEC-F007-01) and may add or change seeds. A hard-coded 24 in T019 could fail, or pass for the wrong reason. | Have T002 record the actual seed count after the F-008 merge (in `implementation-notes.md`). T019 should count the files in `data/synthetic/seeds/` rather than assert 24. |
| M2 | Approval coverage | MEDIUM | `governance/approvals/007-document-store-connector/G3.yaml` artifacts list; tasks.md Input and Sources | Tasks build from `test-strategy.md` (every `T-…` id), `connector-specification.md`, `mock-specification.md`, `ring-fencing-residency.md`, `nfr-verification-plan.md`, `privacy-assessment.md` and ADR-001 to ADR-004. None of these is in the G3 approval's hash list. tasks.md itself labels `test-strategy.md` "not in the G3 list". `test-strategy.md` Sources still cite spec `014c5bafeba5`. | The G4 approver confirms these files as part of the approved design, by hash, in the G4 record. Or ask for them to be added at a G3 re-approval. |
| M3 | Coverage gap (SC) | MEDIUM | spec.md SC-013 ("zero label calls are made by F-018 or F-024 code"); tasks Coverage SC line; T089 | This part of SC-013 cannot be built or tested in F-007, and no task records who carries it. T089 lists F-018 and F-024 items, but not this one. | Add this SC-013 clause to the T089 hand-off for F-018 and F-024 (an implementation-notes line; no tasks.md change needed beyond the approved T089 scope). Or let the approver accept it as F-018/F-024's. |
| M4 | Ambiguity | MEDIUM | spec.md FR-020, Story 4 s20; plan DEC-F007-09; tasks T023 | Story 4 s20 says the mock sends change notifications "for each such operation for which real SharePoint sends change notifications". Real SharePoint can notify on drive changes, but the plan subscribes to none and copies delta only (DEC-F007-09). The spec's other branch ("where the connector uses no such operation") applies only if "uses" means "subscribes to". | Clarify in the spec that "an operation the connector uses" means a subscription the connector creates. Then T023's description check matches the spec without interpretation. |
| L1 | Terminology / ordering drift | LOW | plan.md Summary item 4, "Order with F-008", DEC-F007-02; test-strategy T-SEED-06 | The plan and test strategy say "T001 re-reads the base version". In tasks.md, T001 is the G3 carry-in and **T002** reads the base. | None for implement: tasks.md is the operative list. Correct the plan text at the next plan change. |
| L2 | Stale hash | LOW | plan.md line 3 and Sources (`014c5bafeba5`); test-strategy Sources (`014c5bafeba5`) | The current spec is `2ec56454077b`. T001 fixes `plan.md` as the G3 note asks; `test-strategy.md` is not in T001's scope and stays stale. | Accept, or extend the carry-in at the code gate. |
| L3 | Coverage table drift | LOW | tasks.md Coverage, SC line | SC-004 lists T052, T053, T055, T056 but omits T054 (T-MOV-05). The test strategy maps T-MOV-05 to SC-004. | Informational; T054 exists and tests the held state. |
| L4 | Loose trace tags | LOW | tasks T001 `[FR-012]`, T002 `[FR-027, FR-035]` | Setup and gate tasks carry FR tags that only loosely describe them (hash update; merge check). | Informational. |
| L5 | Hand-off gap | LOW | tasks T088; nfr-verification-plan NFR-001 row ("at rest: vendor, sandbox") | The sandbox hand-off list does not include evidence for encryption at rest, which the NFR plan assigns to a person in sandbox. | Add it to `sandbox-handoff.md` when T088 runs (within T088's scope). |
| L6 | Ambiguity (deliberate) | LOW | spec.md body: "(assumed - pending review)" on Q1, Q3–Q8 | Defaults confirmed at G2 still read "assumed - pending review" in the body. The Clarifications note and spec-changes say this was kept on purpose. | Accept; readers rely on the Clarifications note. |
| L7 | Requirement without FR | LOW | tasks T038 (T-STO-06, 4,194,305 bytes → `bad_data`); plan DEC-F007-07 | The file-size limit traces to a decision (DEC-F007-07, product owner) and API-05, not to a spec FR. | Informational; the decision is recorded. |

## Coverage summary

All 37 FRs and 4 NFRs have at least one task and at least one test task (tasks.md Coverage table, checked line by line). All 14 SCs map to tests.

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T008–T010, T037, T045, T053, T058, T064, T078 | Affected by C1 |
| FR-002 | Yes | T009, T021, T037, T049 | |
| FR-003 | Yes | T038, T043, T047, T050 | |
| FR-004 | Yes | T020, T021, T028 | |
| FR-005 | Yes | T038, T039, T047, T049, T081 | |
| FR-006 | Yes | T052–T060, T089 | Affected by C1 |
| FR-007 | Yes | T041, T049 | |
| FR-008 | Yes | T012, T037, T061–T064, T078 | Affected by C1 |
| FR-009 | Yes | T009, T038, T046, T066 | |
| FR-010 | Yes | T038, T048, T054, T058–T060, T065, T067 | |
| FR-011 | Yes | T065, T067, T076, T080, T087 | Text conflict H1 |
| FR-012 | Yes | T001, T004, T029 | |
| FR-013 | Yes | T005, T008, T010, T013 | |
| FR-014 | Yes | T024, T030, T065, T079, T088 | |
| FR-015 | Yes | T006, T011 | |
| FR-016 | Yes | T006, T011, T068, T072 | |
| FR-017 | Yes | T043, T045, T050, T069, T073, T082 | |
| FR-018 | Yes | T040, T081 | |
| FR-019 | Yes | T044, T051 | |
| FR-020 | Yes | T020, T023, T024, T028–T030 | Ambiguity M4 |
| FR-021 | Yes | T023, T031, T033, T076, T080 | |
| FR-022 | Yes | T020, T021, T028 | |
| FR-023 | Yes | T022, T025, T029, T032 | |
| FR-024 | Yes | T023, T031 | |
| FR-025 | Yes | T022, T084 | |
| FR-026 | Yes | T004, T014, T026 | |
| FR-027 | Yes | T002, T003, T014, T016, T017, T019, T026, T027 | Seed count M1 |
| FR-028 | Yes | T026, T039, T040, T081 | |
| FR-029 | Yes | T014, T026 | |
| FR-030 | Yes | T034–T036 | |
| FR-031 | Yes | T015, T026 | |
| FR-032 | Yes | T014, T026 | |
| FR-033 | Yes | T003, T018, T027 | |
| FR-034 | Yes | T071, T075 | No mechanism designed, H2 |
| FR-035 | Yes | T002, T038, T041, T049, T052, T057 | |
| FR-036 | Yes | T042, T049 | |
| FR-037 | Yes | T003, T004, T007, T012, T063 | |
| NFR-001 | Yes | T006, T011, T045, T083 | At rest: sandbox (L5) |
| NFR-002 | Yes | T070, T074, T086 | Headroom is F-036's (DEC-F007-13) |
| NFR-003 | Yes | T077, T083 | |
| NFR-004 | Yes | T003, T006, T011, T032, T083, T085 | |
| SC-001 … SC-012, SC-014 | Yes | as tasks.md Coverage and test-strategy "Success criteria to tests" | |
| SC-013 | Partial | T038, T041, T052, T053 | The F-018/F-024 clause has no task or hand-off (M3) |

Requirements **without** tasks: none.

## Constitution alignment issues

- **P6 Identity and security by default: CRITICAL (C1).** The service identity removes an item during a user-present operation, and the service list in the baseline does not cover that use.
- **P5 Contracts before implementation:** contracts exist before code. The lint check is still not run, and the plan's own "by G4" deadline is not met by the tasks (H3).
- P10 Test first: every behaviour task has an earlier failing-test task. T009 (types only) is checked by type-check, as the G4 pack notes. No gap found.
- No other principle conflict found (P1–P4, P7–P9, P11–P20).

## Unmapped tasks

None without an ID. T001 and T002 carry only loose FR tags (L4).

## Metrics

- Total Requirements: 55 (37 FR, 4 NFR, 14 SC)
- Total Tasks: 92
- Coverage % (FR and NFR with ≥ 1 task): 100% (41/41); SCs with ≥ 1 test: 100% (14/14, one partial)
- Ambiguity Count: 2 (M4, L6)
- Duplication Count: 0
- Critical Issues Count: 1

Critical Issues Count: 1

## Next actions

1. **C1 blocks G4.** Raise G02 to the G1 owners (constitution) and to the product owner, architect and security lead (design). Do not run `/speckit-implement` until a written decision exists: waiver with baseline change request, redesign, or G1 interpretation. Then update the plan's P6 row and ADR-003 and re-approve G3 (`/speckit-plan` refinement under a person's decision).
2. Fix H1 (FR-011 text) together with C1's outcome.
3. Resolve H2 before implement: add the audit-event mechanism to the plan or mock specification, or narrow T-AUDIT-01 and move the rest to the sandbox hand-off.
4. Close H3 at G4: run Spectral, or record a decision moving P5's lint to G5.
5. MEDIUM and LOW items can be accepted by the approver or fixed with the notes above.

Would you like me to suggest concrete remediation edits for the top 4 issues (C1, H1, H2, H3)? None will be applied without your approval.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | G2/G3 re-approved | `2ec56454077b` |
| `specs/007-document-store-connector/plan.md` | G3 | `849d921116c0` |
| `specs/007-document-store-connector/tasks.md` | G4 candidate | `4b6765edb57c` |
| `specs/007-document-store-connector/test-strategy.md` | Plan stage | `017662c9ee2b` |
| `specs/007-document-store-connector/data-model.md` | G3 | `0f25618e00fd` |
| `specs/007-document-store-connector/architecture/ADR-003-service-role-for-folder-setup-and-cross-scope-removal.md` | Proposed | not hashed |
| `specs/007-document-store-connector/nfr-verification-plan.md` | Plan stage | not hashed |
| `specs/007-document-store-connector/checklists/spec-changes.md` | After plan feedback 2 | not hashed |
| `governance/approvals/007-document-store-connector/G3.yaml` | 2026-12-03 | not hashed |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` (as cited in spec Sources; not recomputed) |
| `governance/baseline/integration-simulation-spec.md` (§3.2, SIM-CON-06) | v1.5 | `8c40d051c99b` (as cited; not recomputed) |
| `governance/baseline/nfr-spec.md` (NFR-SEC-A11) | v1.5 | `aa7beebf95af` (as cited; not recomputed) |
| `governance/semantics/integration-catalogue.yaml` (SYS-004) | 2.7.0 | `967b17b44fea` (as cited; not recomputed) |
| `prompts/analyze-report.md` | Unversioned | not hashed |
