# G6 pack — F-022 (converge)

**Blocked** — the implementation is not complete. Mode of all evidence: simulated or inspection only; nothing was run in sandbox.

## Gate check (Observed)
`check_gate.py --feature 022 --gate G4` fails only on G3 STALE for `contracts/issues-positions-bff.openapi.yaml`, `message-library-answer-key.schema.json` and `record-store-f022.openapi.yaml`, which T002 and T021 told the implementer to change. Carried on per AGENTS.md; a person re-approves. G5 PR merge: not confirmed (no merged PR seen).

## Classification (Observed by file inspection; tests not re-run this session)
| Area | State |
|------|-------|
| US6 pack, contracts, schemas, record-store rules, access model (T001–T025) | met in simulated mode (24 tasks ticked) |
| US1 issues (FR-001…), US2 library, US3 approval, US5 review, US4 draft privacy | **missing**: no BFF issue or position doors, no `apps/web` feature folders, no read-door tests; T026–T085 open |
| Earlier-item pack tests after pack 2.31.0 | partial/contradicts: fail; appended as T086 |
| T003 renumber RS-20..26 to RS-38..44 | needs a person (edits approved plan documents) |

## Appended
Phase 11 Convergence: T086. Remaining open work is already tracked by unticked T003, T026–T085 and was not duplicated.

## A person must still do
- Write the GEN-034 review record under `governance/approvals/` (blocks about 15 system suites).
- Decide T003 renumbering; re-approve the stale G3 files.
- Run in sandbox: RS-20..26 and the three actions in Dataverse, the tamper test, refused-write log, ring-fencing, real assistant behaviour (see T071).
- Run `uat.md` scenarios when built.

## Sources used
| Path | Version | Hash |
|------|---------|------|
| specs/022-…/tasks.md, implementation-notes.md | working tree | not computed |
