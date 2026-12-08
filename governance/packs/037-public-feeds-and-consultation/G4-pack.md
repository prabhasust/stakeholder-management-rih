# G4 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Needs input.** The analysis found 0 critical issues, 2 high, 6 medium and 5 low. Traceability passed. One G3 condition is still open: **OI-04 had to be answered before G4**, and no decision record answers it yet. The agent does not approve.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/037-public-feeds-and-consultation/tasks.md` | `c23c5556d4f7d1432b57065e0db753a936e4441c56730618488ed97177089a5e` |
| `specs/037-public-feeds-and-consultation/traceability.md` | `8e564009a4071669a07424eb39f52e1c72e6a7e7dc6770fa38b12f78b947a849` |
| `specs/037-public-feeds-and-consultation/analysis.md` | `8fd47c63ef192ae3c539d1d9033b3c50b219e3d451ec8c03163fa9ae84e6d53e` |

Unchanged and still approved: `spec.md` (G2, `a241ec10b892`) and `plan.md` (G3, `148f16e53279`). Hashes are **Observed** (`shasum -a 256`, this session). `governance/packs/037-public-feeds-and-consultation/analysis-report.md` is a copy of `analysis.md`.

## 2. Summary

1. There are 75 tasks in 12 phases. The order is: pack and answer key, then mocks, then the safe connector core, then the reads (directory, policy and consultations, receipt), then faults, then the scenario engine and probe, then evidence.
2. All 31 requirements (FR-001 to FR-027, NFR-001 to NFR-004) have test and build tasks. Every test id in `test-strategy.md` is written by a task.
3. Tests come first for every behaviour, with one planned exception (T069, finding T1).
4. Four human actions: H1 review records (blocks the start-path tests), H2 OI-04 (due **before G4**), H3 secret scan, H4 OI-02 (before F-045's plan).
5. No new package, screen, Graph scope, region or charge. Mode is simulated only.

## 3. Checks run (Observed, this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 037 --gate G3` | PASSED (WVR-001 note) |
| `check_gate.py --baseline` | PASSED |
| `check_traceability.py --feature 037 --stage tasks` | PASSED: no requirement without a task, no task without an id, no unknown id |
| Test ids, `test-strategy.md` against `tasks.md` | every id is covered |
| Systems, connectors and controls against the registers | all present |
| build, test, lint, type check, scan | not run (analyze stage, nothing built) |

## 4. Findings for the approver (full table in `analysis.md`)

| ID | Severity | What | Decision needed |
|---|---|---|---|
| G1 | HIGH | OI-04 (receipt identifier class) is not answered, and G3 requires an answer before G4 | Catalogue owner and compliance owner record a decision, **or** the approver writes in `G4.yaml` that it moves to a later gate, with a reason. The build keeps the restrictive handling either way (DEC-F037-16). |
| T1 | HIGH | T069 (offline start test) is written after its code. This is a P10 gap, which the code gate decides | Move T069 before T026 and T027, or accept it as a known P10 gap for G5 |
| I1 | MEDIUM | The plan says pack 2.11.0, but the base already has 2.11.0 (F-051). T002 takes 2.12.0 by DEC-F037-10 | Accept. Plan text is corrected and re-approved at G5 |
| I2 | MEDIUM | Review ids GEN-017 and GEN-009-R7 are already used | Accept H1's "use the generation log ids" |
| I3 | MEDIUM | data-model §4 says "five" engine items; §2 lists four | Fix at G5 |
| D1 | MEDIUM | T027 and T015 edit two merged-feature files that are not in the CR list | Accept as part of CR-F037-04 and CR-F037-05 |
| H1 | MEDIUM | Start-path tests wait on the person-written H1 records | Plan H1 straight after T016 |
| C1 | MEDIUM | The Constitution Check was made against 1.4.0. 1.5.0 adds P21 (screens), which does not apply here | Add an N/A row at G5 |

The 5 low findings need no decision at G4.

## 5. Risks carried

- OI-02 (CON-16 does not read consultations): open, due before F-045's plan.
- OI-01 and OI-05: no feature carries them (replanning).
- RF-F037-01 and OI-03: real sources and their location, before live.
- DEC-F037-20: F-045 decides.

## 6. Human gate

G4: the tech lead approves and the QA lead is consulted (WVR-001: one approver until 2027-03-31). Any critical finding would block G4. There are none.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/analysis.md` | This stage | `8fd47c63ef19` |
| `specs/037-public-feeds-and-consultation/tasks.md` | Draft | `c23c5556d4f7` |
| `specs/037-public-feeds-and-consultation/spec.md` | G2 | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` | G3 | `148f16e53279` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/approvals/037-public-feeds-and-consultation/G3.yaml` | 2026-12-08 | — |
