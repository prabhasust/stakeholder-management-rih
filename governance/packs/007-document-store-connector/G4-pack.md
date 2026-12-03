# G4 pack — 007-document-store-connector — prepared by agent for human review

**Blocked.** `/speckit-analyze` ran on 2026-12-03 and found **1 CRITICAL** issue (C1). By the analyze skill's rule, a critical finding blocks G4 until a person decides it. Report: `governance/packs/007-document-store-connector/analysis-report.md` (summary) and `specs/007-document-store-connector/analysis.md` (full). `tasks.md` is unchanged since this pack was first written (`4b6765edb57c`, **Observed** by recomputed hash).

## 0. Analysis result (added at the analyze stage)

Critical Issues Count: 1

| ID | Severity | What a person decides or does |
|---|---|---|
| C1 | CRITICAL | The cross-scope move removes the old item as the service while a user is present. This conflicts with constitution P6, NFR-SEC-A11, SIM-CON-06, SIM §3.2 ("CON-05 SharePoint (folder set-up only)") and SYS-004 `acts_as`; the plan asks for no waiver. Decide one: a waiver under constitution Part C.5 plus a baseline change request; a redesign; or a G1 interpretation. Then update the plan's P6 row and ADR-003 and re-approve G3. |
| H1 | HIGH | Align FR-011 ("service permission for folder set-up only") with C1's outcome. |
| H2 | HIGH | Say how a read through the documents mock becomes an event that CON-12's audit read returns (T071/T-AUDIT-01), or narrow the test and hand the rest to sandbox. |
| H3 | HIGH | The plan said contract lint (P5) closes by G4. Run Spectral now, or record a decision moving it to G5. |
| M1–M4, L1–L7 | MEDIUM / LOW | Accept or fix as listed in the report. None blocks on its own. |

Coverage: 41/41 FR and NFR have tasks; 14/14 SCs map to tests (SC-013 partial, M3).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/007-document-store-connector/tasks.md` | `4b6765edb57c0167792ffbb5eda196ec48bcdf164a94b40a8d1cbc8ea5789be7` (first 12: `4b6765edb57c`; recheck with `check_gate.py --hash` after any later edit) |

Built on G3 (`governance/approvals/007-document-store-connector/G3.yaml`; `check_gate.py --feature 007 --gate G3` **Observed** passed, waiver WVR-001).

## 2. Summary

- **92 tasks, 10 phases.** Phase 1 setup (T001–T003), Phase 2 foundations (T004–T013), then by story in build order: US4 mock and seed (T014–T033), US5 answer key (T034–T036), US1 store, read and access (T037–T051, the MVP), US2 moves (T052–T060), US3 folder set-up (T061–T064), US6 fault modes (T065–T067), US7 modes, data classes, request id, limits (T068–T076), then polish and closing tasks (T077–T092).
- Tests come before the code they prove in every phase; each test task names what a caller observes. Every test id of `test-strategy.md` (T-ID-01 to T-PAR-01) maps to a task.
- **Order differs from priority** (P1 stories 1, 2, 4; P2 stories 3, 5, 6; P3 story 7): the mock and seed come first because the connector cannot be proven without them (CF-17). Explained at the top of `tasks.md`.
- MVP: Phases 1 to 5 (stop and validate after US1).
- Traceability: `check_traceability.py --feature 007 --stage tasks` **Observed** PASSED (every FR, NFR and baseline ID of the spec is on a task line; no task without an ID; none not in the spec).

## 3. Things a person should know

1. **T001 carries in the G3 approval note**: update the spec hash in `plan.md` (line 3 and Sources) and record the contract parse result in the G3 pack. This makes G3 read STALE for `plan.md` only, which AGENTS.md allows because an approved task asks for it; a person re-approves at the code gate. It is the one task that touches files outside code, tests and `specs/007-…/` notes (the G3 pack is not on the human-owned list).
2. **T002 is a stop condition**: F-008 must have merged into this branch (DEC-F007-01), the pack base version must be read (expected `2.3.0`, giving `2.4.0`), and F-005's contract must read `1.1.0`. F-008 is **not** merged into `main` in this checkout (**Observed**: the `sdd/F-008` branch exists, `main` does not hold it); implement stops until it is.
3. **No human-owned file is written.** Permission register entries (DEC-F007-03, -04), Spectral lint (P5, **not run**), the [Confirm] vendor facts (DEC-F007-11), OI-F007-RB and the sandbox parity run (T-PAR-01) are handed to a person in `sandbox-handoff.md` (T088).
4. **F-006's alert port is not on the base branch.** T060 has the gateway take an alert function and records this in `implementation-notes.md`; F-006 supplies the real one. This is not a stand-in for F-008 (CON-12 is imported, never copied).
5. **Not covered here, carried by others** (T089): headroom against a real request limit (F-036); storing the held `IncompleteMove` (F-006); IT-122 end to end, routes and saving the Document record (F-018, F-024); hold-aside (F-012); Local-size pack (F-048).
6. `tasks.md` has no `[NEEDS CLARIFICATION]` marker.

## 4. Checks run in this step

| Check | Result |
|---|---|
| `check_gate.py --feature 007 --gate G3` | **Observed** passed |
| `check_traceability.py --feature 007 --stage tasks` | **Observed** PASSED |
| Author self-check, "Tasks and analyze" list (`prompts/author-self-check.md`) | Applied; see section 5 |
| Build, test, lint, type check, scan, residency, graph scopes | **not run** (no code in this stage) |
| `.specify/scripts/bash/setup-tasks.sh --json` | **not run** (needed an approval the non-interactive session could not give); the feature folder was taken from `.specify/feature.json` and the paths known |

## 5. Self-check ("Tasks and analyze")

- Tests first: every requirement has a failing-test task numbered before its implementation task (coverage table in `tasks.md`). One exception to note: T009 (port types) is checked by `npm run type-check`, with the operation-list test in T037.
- Tests assert behaviour: each test task states a result, refusal, value or what the mock holds.
- No task writes a human-owned file; the T001 exception is stated in `tasks.md` and asked for by the G3 note.
- Each task names its ids, files and test.
- Commands use feature number `007`; parallel-section task numbers were checked against the task list.
- Analysis report: written at the analyze stage; Critical Issues Count 1 (section 0).

## 6. Open questions for a person

- **C1 blocks G4** (see section 0). H1 to H3 should be settled at the same time.
- The F-008 merge (T002) is a precondition for the implement stage, not for this gate.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | G2/G3 | `2ec56454077b` |
| `specs/007-document-store-connector/plan.md` | G3 | `849d921116c0` |
| `specs/007-document-store-connector/test-strategy.md` | G3 pack | `017662c9ee2b` |
| `governance/approvals/007-document-store-connector/G3.yaml` | 2026-12-03 | not hashed |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
