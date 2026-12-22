**Blocked.** F-032 is not converged: 34 of 138 tasks are ticked (T001 to T028, T129 to T134). Convergence appended 4 tasks (Phase 15, T135 to T138). G6 should not be approved; run `/speckit-implement` for T029 onward first.

# G6 pack — 032-notifications — prepared by agent for human review

Stage: converge (second pass), 2026-12-18, worktree `sdd/F-032`. Simulated mode only. Nothing was committed. The agent approves nothing.

## 1. What you are approving

| File | Change |
|---|---|
| `specs/032-notifications/tasks.md` | Phase 15 Convergence appended (T135 to T138); nothing else touched |
| `specs/032-notifications/uat.md` | Unchanged: draft scenarios, not run |
| This pack | Rewritten for this pass |

Gate state (**Observed**): `check_gate.py --feature 032 --gate G4` failed only on G3 STALE for `data-model.md` and `contracts/notification-settings.schema.json`. T123 and T133 told the implementer to change both, so this is expected and a person re-approves them at the code gate. No G5 PR is merged for this feature.

## 2. Summary

1. Built (**Observed** from files and `implementation-notes.md`; tests not re-run here): T001 to T028 (rules package, settings, tables, RS-45 to RS-49, the `outcome_unknown` enum, the raise builder). T129 to T134 closed the earlier blockers.
2. Not built: T029 to T128 (Teams mock, answer key, connector, send job, doors, screens, story tests, closing checks). Tests for T029 to T031 exist as untracked files but the tasks are unticked. These are already tasks, so none is repeated.
3. Work outside any task, now Phase 15: a stray debug test (T135); run artefacts changed again after T132 (T136); early pack-version 2.32.0 regeneration that touched F-006 and F-009 contract files and is unrecorded (T137); T022's class wording versus the code (T138).
4. No constitution MUST violation found in the built work (**Inferred**).

## 3. Classification

| Area | Class | Evidence |
|---|---|---|
| FR-008, FR-010, FR-042, FR-043, FR-046 (tables, RS-45 to RS-49) | met, simulated | T017 to T024 ticked; `mocks/record-store/notification-*.ts`; early warning only (NFR-INT-11) |
| FR-045 (`outcome_unknown`) | partial | enum added (T025, T026, T130); send job missing |
| FR-038 (pack 2.32.0) | partial | version bumped and regenerated early; Teams items and validate not done (T038) |
| FR-010, NFR-RF-01 (class of tables) | partial | `business` used, T022 says `general-personal` (T138) |
| All other FR and NFR | missing | carried by T029 to T128 |
| NFR-003 | extra | `tests/unit/zz-probe.test.ts`, two `test-results` artefacts (T135, T136) |

## 4. Assumptions and open questions

- Open: SYS-006 delivery line (OI-F032-SVC-OUTBOX, OI-F032-CONSULTED) must be on this branch before T097 and related tests can count as passing.
- Open: confirm `business` as the class for both tables (T138).
- Task count 138 is over MAX_TASKS 40; the size decision is held for the owner.

## 5. What a person must still run in sandbox mode (NFR-INT-11)

Nothing built so far is evidence for these: contract tests against the UST tenant, parity, real access rules (ring-fencing, "seen only by its recipient"), Teams limits and delivery times, once OI-01 and OI-03 close. See `uat.md` and `connectors/teams/SANDBOX-HANDOFF.md` (T070, not yet written).

## 6. Recommendation (not a decision)

Reject G6 for now. Run `/speckit-implement` for T029 to T128 and T135 to T138, then converge again.
