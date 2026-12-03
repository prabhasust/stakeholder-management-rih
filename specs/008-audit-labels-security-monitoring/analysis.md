Ready for review

# Specification Analysis Report — F-008 Audit, Labels, Security Monitoring and Privileged Access

Stage: analyze (read-only for `spec.md`; `plan.md` and `tasks.md` revised under tasks feedback 1). Date: 2026-12-01. Protocol: `prompts/analyze-report.md`. This is the second pass: it regenerates the first report against the revised files.
Traceability: passed (**Observed**, `check_traceability.py --feature 008 --stage tasks`: no requirement without a task, no task without a trace ID, no unknown ID). The G3 gate check was not re-run; the plan is re-approved with this gate (tasks feedback 1), as AGENTS.md "Stale approvals" allows.

**Update at convergence feedback 3 (2026-12-03).** The findings below keep their first-pass wording as the record; where the build has since moved them, this block and the "Where handled" notes say so. OD-3 decisions 1 to 6 are applied: CON-12 is built (T086 to T096); label calls are delegated for the signed-in user and there is no `Sites.Selected`; the sensitivity and retention label lists and the call cap are settings read through `SecuritySettings`; the hub applies no record label; label applies are metered with a monthly cap. C2 therefore no longer holds any task. H2 is closed (T002 passes: the import rule is on this branch, **Observed**). L1's stale wording remains. The Dataverse adapters (T104 to T107) and T124 are still open (C3); the reason is that CON-08 does not carry the four tables (`implementation-notes.md`, "Convergence feedback 3"). Critical Issues Count stays **0**: C3 is a stated, held dependency, not an unmet requirement of the approved task list.

Evidence labels: **Observed** = checked in this session against the file or git; **Inferred** = reasoned from the text.

## Findings

Every finding of the first pass is listed with where it stands. **Critical Issues Count: 0.**

| ID | Severity | Status | Where handled | Summary |
|---|---|---|---|---|
| C1 | CRITICAL | Resolved in `tasks.md` | T123 (first task, before T005, cites FR-010) | The three `reason=` uses (`data-model.md:118`, `architecture.md:276`, `:362`) become `refusal=`, keeping the key. **Observed:** the three lines are still unchanged today, as the edit is the task's job; T123 names it a plan-document update the tasks allow. |
| C2 | CRITICAL | Resolved by decision | Plan decisions table OD-2, OD-3; `tasks.md` T003 and Phase 5 gate; ADR-003; CR-F008-02 | Tasks feedback 1 (option b): OD-2 (four CON-12 register entries approved by a person) and OD-3 (each Graph fact confirmed against the vendor documentation) hold before T086, not before G4. T086 to T096 stay held until both are recorded as met. **Update (convergence feedback 1 and 3):** OD-3 decisions 1 to 6 were taken by the product owner on 2026-12-03 and T086 to T096 are built; the entries stay a person's to approve before any sandbox run. |
| C3 | CRITICAL | Resolved in `tasks.md` | Phases 7 and 8; T124 | The closing tasks (T108 to T122) are Phase 7 and do not wait for F-005. Phase 8 (Dataverse adapters T104 to T107, then T124) is last. T117, T118 and T122 mark their adapter rows "held for F-005", and T124 fills them. **Update (convergence feedback 4):** CR-F008-03 was approved; the four `srih_*` tables are in CON-08's contract, canonical model and records mock; T104 to T107 and T124 are built and the rows are filled. |
| H1 | HIGH | Resolved in `tasks.md` | T065, T077, T069 | T065 tests that a cursor issued before a reset gets 400; T077 builds it; T069 tests that the hub re-reads from the first page after a reset and sends no event twice. |
| H2 | HIGH | Resolved (person action done) | `change-requests.md` items table; T002 | The `security-domain` rule is now in `.dependency-cruiser.cjs` on this branch (**Observed**, convergence feedback 3); T002 is ticked and T100 passes. |
| M1 | MEDIUM | Resolved | `change-requests.md` CR-F008-05; T115 | The key change from `reason` to `refusal` for F-009 and F-043 is listed, owner product owner, due next replanning. |
| M2 | MEDIUM | Resolved in `tasks.md` | T022; Phase 2 dependency line | `[P]` removed; T022 follows T012. The task now says its proof is T046 and T067, which come later. |
| M3 | MEDIUM | Resolved in `tasks.md` | Phase 5 dependency line | Now "after Phase 3 and the T003 gate", naming the tasks T089 and T094 need. |
| L1 | LOW | Open, next revision | `spec.md:222`, `:235`, `:314`, `:466`, `:548`; `plan.md` | Wording "this branch does not yet include `bdacbb6`" is stale. Good news (**Observed**): the commit is merged and SYS-010 lists `general`, so T001 passes. Not edited here: the spec is not an artifact of this gate. |
| L2 | LOW | Resolved | T032 | `FAULT-SYS-011-DUP` and `FAULT-SYS-011-BAD` written in full. |
| L3 | LOW | Handled honestly | T115; Coverage table | The spec's Scope coverage table has no FS-ACC-03 row (**Observed**). The traceability check needs a carrier for the ID, so T115 keeps it and says it has no carrier yet and the spec's next revision should name one. It is not claimed as covered. |
| L4 | LOW | Open, next revision | `spec.md:202` (FR-010) | "both or neither refused" reads two ways; US2-13 is clear. Reword at the next spec revision. |
| L5 | LOW | Resolved | Coverage row NFR-DAT-03; T087, T089 | Row lists T087 and T089 as build and test tasks; both now cite NFR-DAT-03. |
| L6 | LOW | Resolved | T003 | Reads "test: none (recorded state)". |
| R1 | LOW | Stated | Coverage legend | NFR-SEC-A06, NFR-SEC-A11 and SIM-RT-08 have no failing test; the legend now says they rest on scans (T096, T111) and the clock (T022, proved by T046 and T067). |

## Coverage summary

| Requirement key | Has task? | Task IDs (build / test) | Notes |
|---|---|---|---|
| FR-001 to FR-037 | Yes, 37 of 37 | See the `tasks.md` Coverage table and the traceability output | Every FR has at least one "Write failing test" task; FR-010 also has T123 |
| NFR-001 to NFR-005 | Yes, 5 of 5 | NFR-001 T039/T100/T110; NFR-002 T101; NFR-003 T039; NFR-004 T097 (person, sandbox); NFR-005 T026 | NFR-004 is proved by a person in sandbox mode, as designed |
| SC-001 to SC-008 | Yes, 8 of 8 | SC-001/002 T046; SC-003 T042/T043; SC-004 T067/T068/T071; SC-005 T089; SC-006 T098/T112; SC-007 T024/T025/T102; SC-008 T038/T102 | — |
| US1-1 to US1-20, US2-1 to US2-13, US3-1 to US3-8, US4-1 to US4-17 | Yes, 58 of 58 | **Observed** in the first pass: each ID is cited by at least one task; the revision removed none | — |
| Out-of-scope baseline IDs (15) | Carried by T115 (`handoff.md`) | — | See L3 for FS-ACC-03 |

Requirements without tasks: none. Tasks without a mapped requirement: none (traceability, **Observed**).

## Constitution alignment

- **P4 Deliberate boundaries:** met once the import rule is on the base branch and merged into this branch (H2). The design complies.
- **P6 Identity and security:** "Register and approve Graph permissions before use." T003 held every CON-12 task (T086 to T096) until OD-2 and OD-3 were met; OD-3 decisions 1 to 6 are now recorded and `check_graph_scopes.py` passes with 0 problems (**Observed**). CON-12 names two application audit-read scopes and no `Sites.Selected`; label calls are delegated.
- **P1, P5, P10, P11, P18, P20:** no conflict found. Test tasks come before build tasks. Contracts exist before code. The in-memory adapter is test-only (OD-1); the real adapters are the last phase.

## Metrics

- Total requirements: 50 (37 FR, 5 NFR, 8 SC)
- Total tasks: 124 (T001 to T122, T123 and T124; T123 runs first, T124 last)
- Phases: 8 (Phase 7 closing tasks, Phase 8 Dataverse adapters last)
- Coverage: 100% (50 of 50 with at least one task)
- Ambiguity Count: 1 (L4)
- Duplication Count: 0
- Critical Issues Count: 0

## Next actions

- H2 is done (see above).
- A person approves the CON-12 register entries before any sandbox run (`sandbox-handoff.md`).
- CR-F008-03 is decided (approved, convergence feedback 4) and T104 to T107 and T124 are built; nothing further here.
- Plan re-approval with this gate: the plan's decisions table (OD-2, OD-3), `data-model.md` and `docs/architecture/architecture.md` (the latter two change when T123 runs).
- L1 and L4 wait for the next spec revision.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | G3 re-approval draft | `a94371522242` |
| `specs/008-audit-labels-security-monitoring/plan.md` | revised at tasks feedback 1 | `10c7df73c984` |
| `specs/008-audit-labels-security-monitoring/tasks.md` | Ready for review (G4), revised | `de7d294746b0` |
| `specs/008-audit-labels-security-monitoring/data-model.md` | G3-approved, unchanged until T123 | `7cace2a32524` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md` | Proposed, revised at tasks feedback 1 | `5536a439d336` |
| `specs/008-audit-labels-security-monitoring/change-requests.md` | revised at tasks feedback 1 | `fb705bc5c94f` |
| `governance/approvals/008-audit-labels-security-monitoring/G3.yaml` | G3 record, 2026-12-01 | `ceaa7557efea` |
| `docs/architecture/architecture.md` | this branch (uncommitted edits), unchanged until T123 | `3ce2f2d61aaf` |
| `specs/008-audit-labels-security-monitoring/review/tasks-feedback-1.md` | feedback 1 | see file |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
