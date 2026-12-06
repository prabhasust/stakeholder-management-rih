Ready for review

# G4 pack — 019-assistant-connector-and-ai — prepared by agent for human review

Addressed to the tech lead (G4 approver). Prepared 2026-12-05 by the analyze agent (role B07). The approver is a named person, not an agent, and not the author of the tasks.

## 0. Analysis result (run 1, re-checked after tasks feedback 1)

Critical Issues Count: 0

Full report: `specs/019-assistant-connector-and-ai/analysis.md`; summary: `analysis-report.md` in this folder. Revision 2 of this pack: the independent tasks review (`specs/019-assistant-connector-and-ai/reviews/tasks-review.md`, 2 blocking) and tasks feedback 1 (`specs/019-assistant-connector-and-ai/review/tasks-feedback-1.md`, **Decision TF1**, coordinator under DLG-001, 2026-12-05) were applied to `tasks.md` in place.

| ID | Severity | State after TF1 | What a person still does |
|---|---|---|---|
| Review B1 | blocking | `listAiFieldModes` built (T029), tested (T028 T-CTL-13); T-START-01 checks all six operations (T010, T035) | — |
| Review B2 | blocking | Read rule tested: U1 grant, U5 (no hub role) 403 and logged (T028 T-CTL-12) | — |
| H1 | HIGH | Decided by TF1 item 11 | Record as a written G4 condition: Spectral lint result due by G5 (tech lead). P5 not passed until then |
| M1 | MEDIUM | T028 T-CTL-11 | — |
| M2 | MEDIUM | T024 T-PERM-05 (U6) | — |
| M3 | MEDIUM | First-failing row points to T019, T020, T028 (T001, T035) | — |
| M4 | MEDIUM | STOP after T022 at the Phase 5 checkpoint in `tasks.md` | Coordinator: review and give a written go-ahead |
| M5 | MEDIUM | Decided by TF1 item 10 | Coordinator: list §1 table 2 with hashes in the G4 record |
| L1–L7 | LOW | L2, L3, L5 applied in `tasks.md`; L1 is in the human-owned `G3.yaml` | A person sets `conditions` in `G3.yaml` when next editing it |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/019-assistant-connector-and-ai/tasks.md` | `951fd7c4cd865fad004fca46ef22e3b3d4e417595221afef8268ef105d45d408` |
| `specs/019-assistant-connector-and-ai/analysis.md` | `d33feedeab6d532999374e36a25b59977ecbd7a07cc1f2f15c2d7934cb6c5138` |
| `specs/019-assistant-connector-and-ai/traceability.md` | `ce729f9073c59755da61b21e6686782188cc78b03906ff42f14092e42c2804c5` |

**Confirmed by hash** (**Observed** with `shasum -a 256` in this step; each equals G3-pack §1, so nothing changed since G3): the plan-stage files tasks build from that are not in `G3.yaml`.

| File | SHA-256 (12) |
|---|---|
| `spec.md` | `8ab43460ad0d` |
| `test-strategy.md` | `a6d5fe2e7916` |
| `connector-specification.md` | `b78551a30b84` |
| `mock-specification.md` | `146d85124394` |
| `architecture/change-requests.md` | `a528ee34e31a` |
| `architecture/ADR-F019-01` to `ADR-F019-05` | `7499f1a9d515`, `5278c21bf421`, `4716195102da`, `50e4454bec8f`, `9bc3e58b685e` |
| `docs/architecture/architecture.md` | `1a8693300fdf` |

The G3-approved files (`plan.md` `c208ad21735d`, `data-model.md` `f6b9c6df9588`, `research.md` `544086049a12`, `quickstart.md` `4bbf24c9b78f`, the five contract files) are unchanged: `check_gate.py --gate G3` **Observed** PASSED.

## 2. Summary in five lines

1. 39 tasks in 10 phases (G3 limit 40): setup T001–T002; foundations T003–T006; US4 mock and seed T007–T015; US5 answer key T016–T017; US1 ask T018–T022; US2 source check and permission pack T023–T027; US3 AI controls T028–T029; US6 faults T030–T032; US7 modes and boundary T033–T034; closing T035–T039.
2. Every phase puts its failing tests before its code; T001 parses the four contracts first (G3 condition).
3. The MVP is US1 and US2 together: no answer reaches a caller before the hub's source check (FR-004).
4. No task edits `spec.md` or a human-owned file; hand-offs for a person (sandbox checks, permission register, Spectral, semantics mapping) go to `S/sandbox-handoff.md` (T037).
5. The analysis found no CRITICAL issue; the review's two blocking findings and the MEDIUM items are fixed in `tasks.md` under TF1; the lint condition (H1) and the hash list (M5) are for the G4 record; the run stops after T022 for the coordinator.

## 3. Trace coverage

- FR-001 to FR-034 and NFR-001 to NFR-004: every active requirement has a task and a test task; FR-020 is withdrawn and its carrier is recorded in T037.
- SC-001 to SC-015: each mapped to a test task; SC-013's sandbox part is a person's (T-WRT-03).
- Every test ID of `test-strategy.md` sits on a task.
- `check_traceability.py --feature 019 --stage tasks` **Observed** PASSED (no requirement without a task, no task without an ID, no ID outside the spec).
- IDs missing: none. Edge cases without a test: none (P-03 in-flight switch: T-CTL-11; support administrator: T-PERM-05).
- New test ids added by TF1 and not yet in `test-strategy.md`: T-CTL-11, T-CTL-12, T-CTL-13, T-PERM-05 and the six-operation part of T-START-01. `test-strategy.md` was not edited; T039 lists them for its next revision.
- `check_traceability.py --feature 019 --stage tasks` re-run after the revision: **Observed** PASSED.

## 4. Review results

- Analyze: 1 HIGH, 5 MEDIUM, 7 LOW (critical count in §0); states after TF1 in §0.
- Independent tasks review (E05, `reviews/tasks-review.md`): 2 blocking, 6 worth fixing; all decided by TF1 and applied.
- Earlier reviews carried in: E09 (0 blocking) and E12 (2 blocking, fixed) before G3; plan review pass 3, 0 blocking.

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| H1: Spectral lint of the four contracts and the `srih-errors-use-problem-details` decision for vendor-copy files (DEC-F019-11; written G4 condition, TF1 item 11) | Tech lead | G5 |
| M4: coordinator review at the Phase 5 STOP (after T022) | Coordinator | Mid-implement |
| M5: §1 table 2 hashes in the G4 record (TF1 item 10) | Coordinator | G4 |
| Assumption (TF1 "anything else", most restrictive): approved plan documents are not edited to carry the new test ids; U5 and U6 are fixed by the A-13 rule and re-confirmed in T002 | Tech lead | G4 |
| DEC-F019-05 (Decision PF1, fail closed on not-found sources), with E09-08 | Security lead | G5 |
| OI-01, OI-02, OI-05 before any sandbox run; OI-09 cap carrier | Security lead; product owner and cost owner | Before sandbox; before G6 |

## 6. Changes since last approval

Not a re-approval. `tasks.md`, `traceability.md` and `analysis.md` are new. No G3-approved file changed. Since pack revision 1: `tasks.md` (`fbbd32f30563` → `951fd7c4cd86`) and `analysis.md` (`ce5584856070` → `d33feedeab6d`) revised under TF1; `review/impact.md` gained a TF1 section; `traceability.md` unchanged.

## 7. Agent self-check

- Revision 2 (apply tasks feedback 1): edited `tasks.md`, `analysis.md`, `review/impact.md`, this pack and `analysis-report.md`; `spec.md`, `plan.md` and every G3-approved file untouched (hashes in §1 re-observed).
- Revision 1: rules followed: A1, A4, A6; read-only for `spec.md`, `plan.md`, `tasks.md`. Wrote only `specs/019-assistant-connector-and-ai/analysis.md` (as `prompts/analyze-report.md` asks), and in this folder `analysis-report.md` and this pack.
- Checks run: `check_gate.py --gate G3` **Observed** PASSED; `check_traceability.py --stage tasks` **Observed** PASSED; hashes **Observed**; existence of every file that tasks name as existing **Observed**.
- Not run: `.specify/scripts/bash/check-prerequisites.sh` (execution not permitted in this session; the files were confirmed by listing); build, test, lint, type check, scan, residency, graph scopes (no code at this stage).
- `.specify/extensions.yml`: no `before_analyze` or `after_analyze` hooks.
- Stop events: none. Injection suspects: none (the trap text quoted in Story 4 scenario 17 is test data and was treated as such).

## 8. Recommendation (the agent's, not a decision)

Approve G4 with conditions: (1) the Spectral lint and its rule decision by the tech lead before G5 (H1, TF1 item 11); (2) the implementer stops at the Phase 5 checkpoint for the coordinator's review (M4, now in `tasks.md`); (3) the G4 record lists the hashes in §1, including table 2 (M5, TF1 item 10).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/tasks.md` | revised after TF1 | `951fd7c4cd86` |
| `specs/019-assistant-connector-and-ai/analysis.md` | run 1, re-checked after TF1 | `d33feedeab6d` |
| `specs/019-assistant-connector-and-ai/review/tasks-feedback-1.md` | Decision TF1 | `7cb7b98e89b3` |
| `specs/019-assistant-connector-and-ai/reviews/tasks-review.md` | 2026-12-05 | `4de19cfe3254` |
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
| `governance/approvals/019-assistant-connector-and-ai/G3.yaml` | 2026-12-05 | not hashed |
| `governance/packs/019-assistant-connector-and-ai/G3-pack.md` | revision 3 | not hashed |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |
| `governance/templates/G4-ready-to-build-gate-checklist.md` | 2.0.0 | not hashed |
| `prompts/analyze-report.md` | Unversioned | not hashed |
