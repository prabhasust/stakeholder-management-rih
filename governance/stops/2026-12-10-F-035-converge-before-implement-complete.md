# Stop note — F-035 converge run

**Blocked.**

## What I was doing
Running `/speckit-converge` for F-035 (`specs/035-activity-feed-and-light/`) in role B09.

## What blocked me
1. **Implement is not finished.** In `tasks.md`, T001, T003 to T024 are ticked. T002 and T025 to T084 (60 tasks, Phases 4 to 11) are not. `implementation-notes.md` says "Status: partial (in progress)". Converge must run only after implement has run on the current `tasks.md`. **Observed.**
2. **No G5 pack and no merged G5 PR.** `governance/packs/035-activity-feed-and-light/` holds only G2, G3 and G4 packs. The work sits as uncommitted changes on `sdd/F-035`. The governance step "confirm all G5 PRs are merged by humans" fails. **Observed.**
3. **G4 check output.** It reports G3 STALE for `contracts/activity-bff.openapi.yaml` and `contracts/activity-answer-key.schema.json`. This is the expected case (T001 and T020/T022 told the implementer to change them, and `implementation-notes.md` lists both). It is **not** the blocker. A person re-approves those at the code gate.

## Options
- **A (recommended):** re-run `/speckit-implement` to finish T025 to T084 (T002 needs a clean `npm test` baseline), open the G5 PR, merge it, then run converge. Consequence: converge then finds real gaps, not 60 already-listed tasks.
- **B:** a person waives the G5-merged check for a mid-way converge. Consequence: any task appended now would duplicate unticked tasks already in `tasks.md`, so I would append only gaps not covered by existing tasks (below).

## Gaps already visible that no existing task covers (for B, or for the implementer)
- `tests/security/access-mock-parity.test.ts` fails (49 differences, commitment history rows); cause not proved to be outside F-035.
- Started-system tests fail until a person writes the review record for seed GEN-024 (T024 OPEN item).
- T006 and T007 have no recorded failing run (P10 gap).
- The `tests/contract/served-contracts.test.ts` failure is covered by T025/T033.

## Who decides
The product team / tech lead (owner of the implement stage).

## Last safe state
Commit `0f233615` (`wip(F-035): local changes before cloud run`). I changed nothing: no edits to `tasks.md`, code, spec or plan.
