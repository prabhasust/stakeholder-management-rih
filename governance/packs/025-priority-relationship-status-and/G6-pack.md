<!-- id: F15 | version: 2.0.0 | stage: converge -->
# G6 pack — F-025 Priority, relationship status and heat map — prepared by agent for human review

**Needs input.** Convergence found seven pieces of remaining work, appended as `## Phase 12: Convergence` (T098 to T104). Three need a person's decision first. Nothing here is a decision.

## 1. What you are approving
- `specs/025-priority-relationship-status-and/tasks.md`: Convergence phase (T098–T104) appended; nothing else in the file changed by this step.
- `specs/025-priority-relationship-status-and/uat.md`: 17 draft scenarios (D09), none run.
- This pack. Hashes: not computed by the agent; take them at approval (`check_gate.py --hash`).

Gate check at the start: G3 STALE only for `quickstart.md`, `threat-model.md`, `contracts/relationship-bff.openapi.yaml` and `contracts/relationship-screens-ui.md`, all changed by approved tasks (T001, T094); G4 also stale. Expected at this stage, carried on, and a person re-approves them. **G5 PRs merged: not confirmed** (the branch `sdd/F-025` holds uncommitted work and no merged PR was found); a person confirms.

## 2. Summary
1. 91 of 97 original tasks are ticked. Open: T002, T090, T091, T095, T096, T097; each waits on the findings below.
2. Functional scope (13 doors, form, history, priority list, map, heat map, needs attention, Home row, pack 2.16.0, run book, release notes) is built; the implementer recorded it passing in simulated mode.
3. Three gaps contradict or break earlier work (F-051 T-51-07, F-016 key, speed budget) and need a decision.
4. Security scan and secret scan did not run.
5. The agent could not run tests in this session (commands needed approval), so test results below are the implementer's recorded results: **Inferred**, not Observed here.

## 3. Convergence findings
| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| F1 | partial | HIGH | NFR-001, NFR-PERF-02, SC-007 | `relationship-budgets`: `listNeedsAttention` 100+ store calls vs 62; 4.4–9.5 s vs 3 s (notes, Inferred) | T098 |
| F2 | contradicts | HIGH | FR-008 vs F-051 T-51-07 | `theme-threats`, `count-by-organisation-type` fail; two approved sources disagree (G02) | T099 |
| F3 | contradicts | HIGH | SYN-KEY-01, SYN-KEY-06, FR-025 | five F-016 timeline tests fail on pack 2.16.0 | T100 |
| F4 | missing | HIGH | FR-007, FR-008, FR-019, NFR-RF-01, NFR-PRV-04 | `tests/security` and gitleaks not run | T101 |
| F5 | partial | MEDIUM | FR-008, NFR-RF-01; tests-first rule | two tests have no failing first run | T102 |
| F6 | partial | MEDIUM | NFR-003 | `f009-pack` cites R11, generator builds R12 | T103 |
| F7 | partial | LOW | US2/AC6 | one flaky browser spec | T104 |

Counts: missing 1, partial 4, contradicts 2, unrequested 0. CRITICAL 0 (no constitution MUST violation found; not every principle was re-read line by line, **Inferred**), HIGH 4, MEDIUM 2, LOW 1.

## 4. FR / NFR / AC status
- **Met (evidence Inferred from implementer's runs in simulated mode):** FR-001 to FR-007, FR-009 to FR-025 as built; US1 to US7 acceptance scenarios; 12 browser specs (49 of 50 first run, 1 flaky); accessibility specs at three widths; 84 screenshots.
- **Partial:** NFR-001 / NFR-PERF-02 / SC-007 (F1); FR-008 (F2); test-first for two tests (F5).
- **Deferred by waiver:** the 95% speed measure (WVR-PERF-01).
- **Traceability** (`check_traceability.py --feature 025 --stage implement`, **Observed**): no requirement without a task; FS-R2-09, FS-R2-11 and FS-RPT-01 have no test. They are Release 2 or F-027 items and have carriers in the release notes (T093); the script still reports FAILED.
- **Extra:** none found.

## 5. Sandbox: what a person must still run
Access rules, opinion-field (column) security, report security and Microsoft platform limits count only from real services (NFR-INT-11). Everything above ran against mocks, which are early warning only. A person runs UAT-17 and the access probe on the UST tenant, and reads `sandbox-handoff.md`. Store roles and column security are proved on the mock only (residual in T096).

## 6. Assumptions and open questions
- ASSUMPTION: the implementer's recorded results in `implementation-notes.md` are accurate; not re-run here.
- Open: the T090 choice (a, b, c); the T-51-07 owner's decision; the F-016 key option; P8, OI-F025-01, OI-F025-04, glossary proposals OI-F025-07; DEC-F025-10 outcome; E09 writing audit.
- INJECTION-SUSPECT: none.

## 7. Recommendation (agent's, not a decision)
Do not approve G6. Decide F1 to F3, let `/speckit-implement` run T098 to T104, have a person run gitleaks and the sandbox scenarios, then run converge again.

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/025-priority-relationship-status-and/tasks.md` | working tree | not computed |
| `specs/025-priority-relationship-status-and/implementation-notes.md` | working tree | not computed |
| `specs/025-priority-relationship-status-and/spec.md` | working tree | not computed |
| `governance/packs/025-priority-relationship-status-and/G5-pack.md` | working tree | not computed |
