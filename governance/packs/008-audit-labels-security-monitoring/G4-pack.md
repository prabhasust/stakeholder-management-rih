Ready for review

# G4 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Stage: analyze has run twice; this pack follows tasks feedback 1. Report: `governance/packs/008-audit-labels-security-monitoring/analysis-report.md` (same as `specs/008-audit-labels-security-monitoring/analysis.md`, `359f057f0249`). **Critical Issues Count: 0.**

Addressed to the product owner, who also holds the tech lead, architect and security lead roles under WVR-001.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/008-audit-labels-security-monitoring/tasks.md` | `de7d294746b015536f0a523fa9dcd0a04e673a1584c5d60a184be4d07a262c79` |

Plan files changed with this gate (re-approve them with G4, AGENTS.md "Stale approvals"):

| File | SHA-256 (12) | Change |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/plan.md` | `10c7df73c984` | OD-2 and OD-3 now hold before T086 (decisions table, constitution check row, complexity note) |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md` | `5536a439d336` | same timing change |
| `specs/008-audit-labels-security-monitoring/change-requests.md` | `fb705bc5c94f` | CR-F008-02 timing; new CR-F008-05; two person actions |

Unchanged now, changed later by task T123 (a plan-document update the tasks allow): `data-model.md` line 118 and `docs/architecture/architecture.md` lines 276 and 362 (`reason=` to `refusal=`). Built against: `spec.md` `a94371522242…` (unchanged).

## 2. Summary

1. 124 tasks in eight phases. Every FR, NFR, SC and acceptance scenario has a task (100%). **Observed:** `check_traceability.py --feature 008 --stage tasks` passed after the edits.
2. Test tasks come before build tasks. Contracts exist before code. Simulated mode only.
3. The three critical findings and all other findings of the first analysis are handled; see section 3.

## 3. How each point of your feedback was handled

| Feedback | Where |
|---|---|
| OD-2 and OD-3 option (b), recorded in the plan's decisions table | `plan.md` OD-2, OD-3 rows; ADR-003; CR-F008-02; `tasks.md` T003 and Phase 5 gate; T086 to T096 held |
| Import rule added on the base branch by a person; branch takes it before implement; T002 then passes | `tasks.md` stop conditions and T002; `change-requests.md` items table |
| 1. First task, before T005, `reason=` to `refusal=` (three lines, FR-010) | T123 (numbered T123 so no existing number changes; runs first) |
| 2. Reset clears issued cursors | T065 (test), T077 (build), T069 (hub re-reads, no event twice) |
| 3. Dataverse adapter phase last; closing tasks before it | Phase 7 closing tasks; Phase 8 T104 to T107; T124 fills the adapter rows of T117, T118, T122 |
| 4. `reason` to `refusal` for F-009 and F-043 in change-requests | CR-F008-05, owner product owner, due next replanning |
| 5. T022 not `[P]`, proof stated; Phase 5 line corrected | T022; dependency lines |
| 6. T032 faults in full; T003 "test: none"; NFR-DAT-03 row; FS-ACC-03 | T032, T003, Coverage row (T087, T089), T115 |
| Other items under Worth fixing; analysis findings | `analysis.md` table (all listed with status) |

**Reviewer note (FS-ACC-03):** the feedback says drop FS-ACC-03 from T115 or give it a carrier. Dropping it makes `check_traceability.py` fail ("Requirements without tasks: FS-ACC-03", **Observed**), because the check reads the ID from the spec. T115 therefore keeps it and states that the spec's Scope coverage table has no row for it and no carrier exists yet; it is not claimed as covered. The spec's next revision should name a carrier or drop the ID.

## 4. Still open (person actions, none blocks G4)

- Add the import rule on the base branch; this branch takes it before implement (H2).
- Approve the four CON-12 register entries and confirm each Graph fact before T086 (OD-2, OD-3).
- Spectral install (OD-4) before the contract lint step; F-005 merged before Phase 8.
- L1 and L4 wording in the spec at its next revision.

## 5. Alignment

- **Already in place:** F-002 connector and mock framework, F-003 synthetic pack.
- **What F-008 adds:** logs to the client's security monitoring, every access logged, audit kept seven years, UST support access only by approved, time-limited elevation.
- **Drift from intent:** none found in this stage.
- **Next:** implement. Phases 1 to 7 can finish without F-005 and without the Graph approvals, except T086 to T096.
- **Differentiator idea (Proposal, for later):** when an elevation ends, give the client approver an "access receipt" of the records the support administrator read, from CON-12 audit events for that window. A new requirement for a later feature.

## 6. Checks

- Not run, by design (no code at this stage): build, test, lint, type check, scan, residency, graph-scopes.
- Run (**Observed**): traceability, tasks stage, passed. The G3 gate check was not re-run in this session.

Waiting for human decision on G4.
