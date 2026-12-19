# Independent review: pr gate

Pass: 4

Blocking findings: 0

Scope: the uncommitted changes on `sdd/F-039` after the merge with the base (39aace2a), checked against `review/pr-feedback-3.md` and E06. I relied on the existing G0 to G3 approvals and did not run the G5 check. Observed this pass, run together: `f009-pack` (TS-F009-GEN-02 included), `messaging-seed`, `con-19-connector`, `con-21-exactly-once`, `f039-modes-and-web`: 5 files, 87 tests, all passed. I did not re-run the probe files, `local-start`, build, lint or type check; those results are the author's (Inferred).

## Stale approvals to list for the approver (first item)
- G4 is STALE because `tasks.md` carries T066, T067 and "Phase 11" text beyond ticks (accepted in `pr-feedback-1.md` item 6). Re-approve at this gate.
- G3 is STALE for plan documents the tasks told the implementer to update (`plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, connector, mock and contract documents, `docs/architecture/architecture.md` port lines). Expected; re-approve at this gate.

## Earlier findings (pass 3)
- Blocking 1, `assistant-offline`: **fixed.** Settled as a base failure on the coordinator's observation (feedback 3 point 3); the notes record the evidence, and T063 and T066 are ticked. I did not reproduce it (Inferred).
- Blocking 2, `sendOnce` in `door-registry.ts`: **fixed.** The function and its use are gone; `probeRecordDoors` calls `askRecordDoor(input.send, ...)`. `powerAppToken` stays in the plan entry. Open item OI-F039-PROBE-REUSE is recorded for the product owner.
- Worth fixing items: round 1 and 2 sections are marked superseded and "How to read" now names 2.34.0, GEN-037 and GEN-009-R27 (fixed). `test-results/` is clean in `git status` (fixed). Commits by cause: **not done**, see below.

## Blocking
None.

## Worth fixing
- Nothing is committed on this round. Feedback 3 point 10 asked for commits by cause (`T### [FR-###] summary`). The author reports `prompts/apply-feedback.md` forbids it. A person or the coordinator commits by cause before the PR.
- `tests/integration/local-start.test.ts`: timeouts of 120 s were added to six earlier-feature tests (an earlier feature's file). Feedback 3 point 4 only said to run the file alone; the change is recorded in the notes (round 3 point 2c) with its evidence (6 failed on the 5 s default). List it in the pack with the two probe timeouts so the approver sees all three.
- Ports: `scripts/local-system/system-definition.ts` and the three mocks, connectors, OpenAPI and docs now use 3464 to 3466. Remaining 3455 to 3457 mentions in F-039's `tasks.md` (T022, T024, T026, T028, T050) are history in approved task text and were left as the G4 document; the approver should know they describe the old ports. F-042's entries are untouched.
- `messaging-seed.test.ts` lines 170-171 still carry an older F-042 comment naming GEN-036 and GEN-009-R26. It is dated history, but the new F-039 paragraph below it is clear; no action needed beyond awareness.
- The G5 pack should cite the command used for each run-alone result and say which parts of WVR-E2E-01 ran (full `npm test` is deliberately left to the coordinator).

## Checked and found sound
- `directory-changes.json` `reviewRecordId` is `GEN-009-R27`; `generation-log.json` and `sys-001-changes.json` carry it; TS-F009-GEN-02 passes (Observed).
- `access-probe-register.test.ts` keeps the full plan; the timeout is 1,200 s with a one-line reason (feedback 3 point 2). Notes record 607.5 s alone (Inferred; not re-run by me).
- `generate-pack.ts` comment above `f039Inputs` says F-039's items come after F-042's, which come after F-031's (point 7). Item order unchanged.
- `seeds-before.json` and the `messaging-seed` comment name the five changed files and current record ids; the test passes (Observed).
- No credential-like values, real data, live connector, Graph scope or region change in the diff. `AGENTS.md`, `CLAUDE.md` and human-owned `governance/**` are not touched by the run.

## Assumed defaults for the approver
None.
