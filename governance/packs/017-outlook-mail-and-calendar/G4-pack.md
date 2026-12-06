# G4 pack — 017-outlook-mail-and-calendar — prepared by agent for human review

**Ready for review.** The analyze stage ran once (run 1, 2026-12-05) and was re-checked after tasks feedback 1 (`specs/017-outlook-mail-and-calendar/review/tasks-feedback-1.md`). No CRITICAL or HIGH finding is open; the count is in `specs/017-outlook-mail-and-calendar/analysis.md` (summary in `analysis-report.md`). Every point of tasks feedback 1 is applied in `tasks.md`.

## 0. Analysis result after tasks feedback 1

| ID | State | What a person decides or does |
|---|---|---|
| G1 | Resolved (item 1) | No task edits `spec.md`; G2 stays valid. T002 records the Story 1 s8 wording in `implementation-notes.md` as a pending spec change; re-approve `spec.md` with it at G5. |
| R1 | Resolved (item 10) | DEC-F017-14 "next minor at merge"; T016 re-runs T004's base reads first. |
| I2, I3 | Resolved (item 11) | Record in the G4 approval: `CalendarPort` has 10 operations; `removeSubscription` and `answerAddressCheck` carry no opt-in state. |
| U1 | Resolved (item 5) | T038 records FR-019 / US7-s5 as Partial; F-018 carries the web-app hop. |
| I5, U2 | Resolved | T010 reads the opt-in counts from T004's value or the answer-key summary, and T020 checks the summary against the seeds; T007 records the vacuous stand-in credential path. |
| I1 | Open, to G5 | Closed by the pending spec change at G5. |
| C1 | Open, to G5 | P5 contract lint (Spectral) is not run. Tech lead, by G5. In T038. |
| C2 | Open, to G5 | P7 fail-closed exception for `removed` changes (DEC-F017-21). Security lead confirms by G5. In T038. |
| I4, I6, A1, D1, T1 | Open, LOW | See `analysis.md`. No task change. |

**Assumption A-T4** (most restrictive option, feedback "anything else"): T026 stubs the six change and subscription operations of `CalendarPort`, each refusing `unavailable` with no request sent, so the Phase 6 checkpoint type-checks; T028 fails against them first.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/017-outlook-mail-and-calendar/tasks.md` | `7273f9179dd84d682e2852b139a5885d7c90c22b24fa55400deafbc6b1e867f9` (first 12: `7273f9179dd8`) |

**Observed**: G2 and G3 pass today (re-run after tasks feedback 1: `--gate G3` and `--gate G2 --no-chain` both `GATE CHECK PASSED`, WVR-001 note). Every file `tasks.md` cites matches its "Sources used" hash: `spec.md` `75e5dc642c22`, `plan.md` `40a907c2a8da`, `data-model.md` `187cf6ed1f49`, `test-strategy.md` `50c90c8fe5e4`, `threat-model.md` `dc3d82b45c62`, `contracts/outlook-ports.md` `99539f60851a`, `nfr-verification-plan.md` `19fd41eb85fc`.

Note: `tasks.md` and `traceability.md` are uncommitted in the worktree. The driver's WIP snapshot commits them.

## 2. Summary

- **40 tasks, 10 phases** (the plan's cap is 40):
  - Setup and G3 carry-ins: T001 to T004 (contract parse first).
  - Foundations: T005 to T009.
  - US4 mocks and seeds: T010 to T019.
  - US5 answer key: T020, T021. This is the **coordinator review point**.
  - US1 mail read (the MVP): T022 to T024.
  - US2 calendar read: T025 to T027.
  - US3 changes and subscriptions: T028 to T030.
  - US6 faults: T031, T032.
  - US7 framework rules and probe: T033 to T036.
  - Closing: T037 to T040.
- **Test first**: every build task follows the test task that proves it. A-T3 holds back retry, timeout, breaker, filter, limiter and diagnostics until their own tests (T031, T033) fail first; `health()` is a stub returning `unavailable` until T036.
- **Parallel**: T022 and T025 run in order, not together (shared harness and test file).
- **G3 approval items 1 to 4**: (1) and (3) are T002 (item 3 as a pending spec change in the notes, not a `spec.md` edit), (2) is T003 (DEC-F017-23, a 1,000 ms per-lookup limit, value **Proposal**), and (4) is T001.
- **One CR per task**: CR-F017-01 is T015, T016 and T021; CR-F017-02 is T019 and T035; the port interfaces are T003 and T008.
- **Human-owned files**: no task writes one. Changes needed there are written as notes in `S/sandbox-handoff.md` (T038).

## 3. Things a person should know

1. During implement, the gate check will report G3 STALE for the plan documents T002 and T003 change (`plan.md`, `contracts/outlook-ports.md`, `data-model.md`, `threat-model.md`), which AGENTS.md allows. G2 stays valid. At G5, re-approve those and `spec.md` with the pending Story 1 s8 wording.
2. **Open items unchanged from G3**: OI-01 (scopes `proposed`), OI-03 (residency not recorded), OI-08 (D19 vs NFR-SEC-A07), OI-09 (IT-06 / Correspondence), OI-F017-03 (no on-behalf-of exchange). None blocks simulated-mode implementation.
3. **Decisions due before G5**: the DEC-F017-19 and DEC-F017-23 values (architect); DEC-F017-21 and the C-03 residual (security lead); Spectral (tech lead).

## 4. Checks run (this stage)

| Check | Result |
|---|---|
| `check_gate.py --feature 017 --gate G3` | **Observed** PASSED (WVR-001 note) |
| `check_gate.py --feature 017 --gate G2` | **Observed** PASSED |
| Test-id cross-check, `test-strategy.md` ↔ `tasks.md` | **Observed** every id present |
| `check_traceability.py --feature 017 --stage tasks` (after tasks feedback 1) | **Observed** TRACEABILITY PASSED; 40 tasks |
| Build, test, lint, type-check, scan | not run (read-only analyze stage) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/analysis.md` | run 1, re-checked after tasks feedback 1 | `a73773ea3bf1` |
| `specs/017-outlook-mail-and-calendar/tasks.md` | tasks stage, after tasks feedback 1 | `7273f9179dd8` |
| `specs/017-outlook-mail-and-calendar/review/tasks-feedback-1.md` | tasks feedback 1 | `21e4b1ab5a31` |
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/plan.md` | G3-approved | `40a907c2a8da` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |

## Gate status

G4: not approved (filled only by the approval record).
