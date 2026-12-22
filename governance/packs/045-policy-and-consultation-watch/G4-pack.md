# G4 pack — 045-policy-and-consultation-watch — prepared by agent for human review

**Needs input.** The analysis found 0 critical, 4 high, 4 medium and 5 low findings. Nothing blocks G4 by rule, because no finding is critical. However, the four high findings are things the G3 approval notes asked for that `tasks.md` does not yet do. The agent recommends sending the tasks back for those four before approval. The agent does not approve.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/045-policy-and-consultation-watch/tasks.md` (untracked on the branch) | `55a99c33556a4766896953135e95d4e4ac5bd90bf52be313193a1d92fe00f9f7` |
| `specs/045-policy-and-consultation-watch/analysis.md` | `5c6418954f0a961996328595635dcc74d782d8fe5b8960f2987ae6c9f08896af` |

Unchanged and still approved: `spec.md` (G2, `1daa23bb656d`) and `plan.md` (G3, `b7f84ba00559`), with the other G3 files at their G3 hashes. `test-strategy.md` (`a2716db32f3f`) is unchanged since the G3 pack. Hashes are **Observed** (`sha256sum`, this session). `analysis-report.md` in this folder is a copy of `analysis.md`.

## 2. Summary

1. There are 111 tasks in 10 phases: setup, foundation (tables, persona, store port, settings, Problem reasons, BFF shell, harness), then the pack and answer key (US5), list (US1), links (US2), receipts (US3), sources and faults (US4), start path and probe, accessibility and pictures, and closing. There are also six human actions.
2. All 25 FR and NFR, and all 7 buildable success criteria, have test and build tasks. `check_traceability.py` passes.
3. Each behaviour has a test task before its build task. T003 says it passes when written. T028, T102 and T104 should say the same (L5).
4. No new package, Graph scope, region or charge. Mode is simulated only. Nothing is lodged at a portal.
5. No constitution MUST is breached.

## 3. Findings the approver should act on

| ID | Severity | What | Proposed action |
|---|---|---|---|
| I1 | HIGH | T083 and T103 check the job's unapproved-source log line without who and when, and T103 says "only". The G3 ruling and US4-5 require who (the service identity), when and what | Fix T083, T103 and the T-SRC-01 row |
| G1 | HIGH | Base commit `19ea4778f` (Catalogue lists the watch read; DEC-F045-P03-CON16) is **not** in `sdd/F-045` (**Observed**). H1 still calls OI-F045-SVC open. Without the base, the job is unregistered in the started system, and FR-016 and SC-006 become a P10 gap | A person or the driver updates the branch from the base. The tasks update H1 and make T046, T094 and T098 prove the registered path |
| G2 | HIGH | No task fills in `privacy-assessment.md` §6 or records the G3 conditions P6 and P8 as met, as G3.yaml asks | Add the task |
| G3 | HIGH | No task applies the Spectral lint fixes, as G3.yaml asks. The rules also forbid editing the contract, so there is no path to do it | Add the task with a named change request as the one exception |
| G4 | MEDIUM | The FR-014 audit of "watch item stored" (store change history) is untested | Extend T036 or T039 |
| G5 | MEDIUM | The FR-001 read interval from the setting is untested | Extend T039 or T046 |
| I2 | MEDIUM | 9 test ids have no `test-strategy.md` row | Add the rows |
| I3 | MEDIUM | The plan's DEC-F045-07 and DEC-F045-08 narrow FR-010 and US3-1. The spec text still says OI-F045-SVC is open | Record in `G4.yaml`, or raise a spec change request |

Low findings L1 to L5 (ID typos that traceability cannot see, two task tags, one budget case, one edge case, P10 wording) are in `analysis.md`.

## 4. Checks run (Observed, this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 045 --gate G3` | PASSED (WVR-001 note) |
| `check_gate.py --baseline` | PASSED |
| `check_traceability.py --feature 045 --stage tasks` | PASSED: no requirement without a task, no task without an id, no unknown id |
| `git merge-base --is-ancestor 19ea4778f HEAD` | not merged |
| build, test, lint, type check, scan, residency, graph scopes | not run (analysis stage is read-only, with no code) |

## 5. Risks carried

- G1: until the base is merged, every task that needs the job registered in the started system waits, or proves only the not-registered path.
- OI-02 and OI-04: open with their owners (H2), before any sandbox or live use of CON-16.
- OI-01 (FS-R2-05) and OI-F045-SRC: no carrier in this feature (T110 records them).
- DEC-F045-16: contract parse at T003, and Spectral lint by a person before G5 (H4).
- WVR-PERF-01: load runs at F-036.

## 6. Human gate

G4: a person reviews this pack and `analysis.md`, then approves or rejects gate G4. Any critical finding would block G4, and there is none. The agent does not approve, merge or mark the gate passed.
