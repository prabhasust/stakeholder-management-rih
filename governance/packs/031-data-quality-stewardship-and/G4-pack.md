Blocked

# G4 pack — F-031 Data quality, stewardship and weekly digest — prepared by agent for human review

## 0. Analysis result (`/speckit-analyze`, 15 Dec 2026): Blocked by 3 Critical findings

Full report: `governance/packs/031-data-quality-stewardship-and/analysis-report.md` (same text as
`specs/031-data-quality-stewardship-and/analysis.md`). **Critical Issues Count: 3**. A Critical finding blocks G4.

| ID | Severity | In two lines |
|---|---|---|
| C1 | CRITICAL (P3) | Option A keeps a second copy of the group-to-role mapping and changes F-006's and F-034's settings doors (T088, T089). The plan and CR-F031-01 both say this needs a change request on F-006 and F-034, and no task writes one. |
| C2 | CRITICAL (P5) | The new notice inputs route on the background service (T086, T088, T102) has no contract file. The ADR in T004 is not a contract. |
| C3 | CRITICAL (P6) | The backend's service-credential forward is not listed in the plan's Constitution Check. The P6 row still lists option B's no-user read. |
| H1 | HIGH | FR-009 mover, Story 3 scenario 8 and SC-005 are MUST but not built under option A. The approved spec and the G3 ruling conflict, and the owner must rule. |
| H2 | HIGH | DEC-F031-01 is marked "not delegated (FB3-7)" but was decided by a coordinator ruling. The owner should confirm or reverse it before implement. |
| H3 | HIGH | The in-memory copies are empty at every start, so the started system sends 0 notices until a person saves again (FR-016, SC-008). |
| H4 | HIGH | T043 expects a position create to set a review date, but no position create door exists (Observed), so the test cannot pass. |
| M1, M2 | MEDIUM | plan.md still reads as option B (T005 does not mark it). `data-quality-settings.ts` is built in T048 before T064 and T061. |

**What unblocks G4**: add the C1-C3 tasks (CR on F-006/F-034, a route contract with a test, the P6 listing) before T086,
and have the owner rule on H1/H2. The tasks hash in section 1 will change when `tasks.md` is edited.

**Approver**: tech lead. Under WVR-001 the product owner holds the role.
**Before you approve**: `check_gate.py --feature F-031 --gate G3` reports **GATE CHECK PASSED** and `check_traceability.py --feature 031 --stage tasks` reports **TRACEABILITY PASSED** (both **Observed**, this session). The agent stopped after writing this pack and did not start `/speckit.analyze` or implement.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/031-data-quality-stewardship-and/tasks.md` | `8783628c508395903601ee09b166c61158a9e1d1bf3dfd7e0fa97f94edc3c001` (re-check at approval: the hash changes if the file is edited again) |

131 tasks in 14 phases. Tests come before the code they prove in every phase. Every FR-001 to FR-029 and NFR-001 to NFR-005 has a task and a test task (coverage table in `tasks.md`).

## 2. Read this first: the G3 record chose option A

The G3 approval record (coordinator ruling under DLG-001, "most restrictive interim, owner may overturn") decided DEC-F031-01 as **option A**: no no-user read. The tasks follow it:

- The notice job reads **copies the backend forwards** when a person saves the group-to-role mapping, the digest defaults or their own choice. T004 writes ADR-F031-07 for this. T005 and T006 mark the plan files that option A changes (`digest-notice-job.md`, `internal-person-status.md`, `connector-impact.md`, `test-strategy.md`, `threat-model.md`). No agent edits FR-016.
- **FR-009's mover rule and Story 3 scenario 8 are not met.** Nothing marks a person Moved. Leaver (Left) and rejoin (Active) are built. T055 tests that no wrong mark is written. T123 records the gap for the owner (OI-F031-DEC01). This is not reported as passed anywhere.
- The G3 notes' three tasks-stage asks are done: TS-43 gains the page cap (400) and 429 burst (T062, T006); T-23 points at TS-43 (T006); TS-33 gains the last-write-wins assertion (T085, T006).

**Decision for you**: the changes in ADR-F031-07 and the marked plan files were not read by the G3 approver. T004 to T006 list them for a person to re-approve at the code gate. If you prefer option B (the mover rule is then built), reverse DEC-F031-01 before implement; the owner decides this, not an agent.

## 3. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature F-031 --gate G3` | **Observed**: passed |
| `check_traceability.py --feature 031 --stage tasks` | **Observed**: passed |
| Human-owned files written | **Observed**: none (the only new files are `tasks.md` and this pack) |
| Build, test, lint, type check, scan | not run (no code in this stage) |
| `/speckit.analyze` | **Observed**: run 15 Dec 2026; 3 Critical, 4 High, 2 Medium, 5 Low (section 0) |
| `check_traceability.py --feature 031 --stage tasks` (re-run at analyze) | **Observed**: passed |

## 4. Open items that remain with people

OI-F031-DEC01 (Moved gap), OI-F031-03 (D12), OI-F031-04 (D14), OI-F031-05 to -09, the baseline change note for FS-DQ-01, and DEC-F031-18 (the outbox is in memory, so F-031 is not run hosted until F-011 supplies a durable store). None is marked satisfied.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/tasks.md` | this pack | `8783628c5083` |
| `specs/031-data-quality-stewardship-and/plan.md` | G3 text | `d21a2dff3a22` |
| `specs/031-data-quality-stewardship-and/spec.md` | G2-approved | `da35b4f06d32` |
| `governance/approvals/031-data-quality-stewardship-and/G3.yaml` | G3 record | `8bef5f4e0e2e` |
| `governance/packs/031-data-quality-stewardship-and/analysis-report.md` | 2026-12-15 | `6271c6a5e171` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
