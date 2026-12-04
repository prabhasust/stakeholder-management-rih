Ready for review

# G4 pack — F-014 Stakeholder register and organisation structure — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/014-stakeholder-register-and-organisation/tasks.md` (working tree, **uncommitted**) | `8f726e170351b325abe285edf6b17e94c65e0d41891cc9697e7950fc1f81ac61` |
| `specs/014-stakeholder-register-and-organisation/analysis.md` (also copied to `analysis-report.md` in this folder) | `c4a5a5459c8fc93ebefd939221577ba26f978738802d01efff63fa5be5176454` |
| `specs/014-stakeholder-register-and-organisation/traceability.md` (generated, untracked) | `483b3192af85258e169cf2065bffed424652341d5bdf0fb80986bdcaeb902dc1` |

`spec.md` (`b6229c14b703`) and `plan.md` (`f52ff07e23e0`) are unchanged since G3 (**Observed**).

## 2. Summary in five lines

- 40 tasks in 13 phases, at the 40-task cap. Order: contract check (TS-01) → six CR test/build pairs → pack 2.6.0
  (US10) → read doors and screens (US1, MVP) → writes and duplicates (US2) → owners (US3) → US4 to US9 → closing.
- Every FR, NFR and SC has a build task and a failing-test task. Traceability PASSED (**Observed**).
- Analysis: **0 Critical**, 1 High, 4 Medium, 6 Low.
- High U1: "one person record per cast person" (FR-029) and "exactly one internal person per hub user, made only by
  the sync" (FR-023, FR-011) are not reconciled for client-staff cast members. A person needs to decide this before
  T013 is written.
- Medium items are test scope and order notes: two read doors join the probe and canary sweep late (O1); TS-02
  "all 19" depends on more than US9's listed dependency (O2); accessibility scope (C1); move refusal (C2).

## 3. Trace coverage

48 of 48 requirements (FR-001 to FR-033, NFR-001 to NFR-003, SC-001 to SC-012) have at least one task. Out-of-scope
IDs are carried only by T039 (release notes). Missing: none. Detail: `analysis.md` "Coverage summary".

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 014 --gate G3` | GATE CHECK PASSED (**Observed**) |
| `check_traceability.py --feature 014 --stage tasks` | TRACEABILITY PASSED; no gaps (**Observed**) |
| `/speckit-analyze` | `analysis.md`: Critical 0, High 1 (U1), Medium 4 (O1, O2, C1, C2), Low 6 |
| Independent tasks review (`reviews/tasks-review.md`) | Not present. No reviewer pass has run on `tasks.md` |
| build, test, lint, type check, scan | not run (analyze stage; no code changed) |

## 5. Assumptions and open questions

| ID | Question | Owner | When |
|---|---|---|---|
| U1 | For client-staff cast members, does the records seed hold any person record, or do internal people come only from the directory sync? Agent recommendation: FR-029's "cast" means the government cast; internal people come only from the sync | product owner (synthetic-data owner) | G4, before T013 |
| O1, O2 | Accept these as order notes recorded in `implementation-notes.md` during implement, or ask for a tasks revision | tech lead | G4 |
| C1, C2 | Accept extra assertions in T015 (TS-40 dialogs, responsive pass) and T025 (move refusal, cross-scope move) as in scope | tech lead | G4 |
| OI-F014-01 to -09 | Open items carried from G3, unchanged; none blocks tasks | as in `plan.md` | as in `plan.md` |

## 6. Changes since last approval

First G4 pack. `tasks.md` was renumbered in the working tree after snapshot `2e317c3` (shell CR moved into Phase 2,
pack into its own Phase 3). Commit it and `traceability.md` before approving, so the approved hash is in history.

## 7. Agent self-check

- Role B07; A1, A4, A6 followed. `spec.md`, `plan.md` and `tasks.md` were not changed.
- Files written: `analysis.md` (feature folder, as `prompts/analyze-report.md` requires),
  `governance/packs/014-stakeholder-register-and-organisation/analysis-report.md`, this pack.
- `.specify/scripts/bash/check-prerequisites.sh` could not run (not executable here; running it through `bash` needs
  approval). Feature paths came from the branch and folder instead, and every required file is present.
- No stop event. No injection suspect.

## 8. Recommendation (agent's, not a decision)

Approve G4 when U1 is decided and recorded in the approval note, and `tasks.md` is committed. The Medium items can
be applied during implement as recorded notes. If you want them in the task list itself, reject with feedback and
re-run `/speckit-tasks`.
