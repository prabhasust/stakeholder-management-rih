**Blocked.** F-032 is not converged: 16 of 128 tasks are built (T001 to T016). Convergence appended 6 tasks (Phase 14, T129 to T134). The two blocking ones (T129, T130) need a person to allow edits to F-005 and F-012 contract files before the build can go on. G6 should not be approved.

# G6 pack — 032-notifications — prepared by agent for human review

Stage: converge, 2026-12-18, worktree `sdd/F-032`. Simulated mode only. Nothing was committed. The agent approves nothing.

## 1. What you are approving

| File | SHA-256 (12) | Change |
|---|---|---|
| `specs/032-notifications/tasks.md` | `0ad61d57266e` | Phase 14 Convergence appended (T129 to T134); nothing else touched |
| `specs/032-notifications/uat.md` | new | Draft UAT scenarios UAT-032-01 to 16, not run |
| This pack | — | New |

Gate state (**Observed**): `check_gate.py --feature 032 --gate G4` passed (waiver WVR-001 noted). No G5 PR is merged for this feature: implement stopped at T016. `tasks.md` is STALE for G4 from this append; a person re-approves it.

## 2. Summary in five lines

1. Built and checked: the rule package, the five settings and their tests (T001 to T016). 34 + 12 tests pass (**Observed** in the implement session's notes, not re-run here).
2. Not built: T017 to T128 — both tables and rules RS-45 to RS-49, the raise builder, the Teams mock, connector and job, the doors, the screens, the story tests and the closing checks. These are already tasks, so converge adds none for them.
3. Two blockers have no task: the record-store contract (F-005) lacks the two new tables (T129), and `outcome_unknown` has two F-012 contract files and three code sites that T026 does not name (T130).
4. Work outside any task: a one-line edit to another feature's test (T131), a changed test-results artefact (T132), two plan-document mismatches (T133), and an undeclared interface addition in F-034's `kinds.ts` (T134).
5. No constitution violation was found in the 16 built tasks. Most of the feature is not yet there to check against it.

## 3. Trace coverage (classification: met / partial / missing / extra)

| ID | Class | Evidence (**Observed** from files read; **Inferred** where marked) |
|---|---|---|
| FR-011 (6 kinds and words) | met, simulated | `packages/notification-rules/kinds.ts`, `words.ts`; T005 passes per notes |
| FR-010 (`teamsAllowedFor`) | partial | rule built (T011); the store, scope-change hook, list and job parts are missing |
| FR-008, FR-043 (event key, row id) | partial | key and UUID v5 built (T012); tables, claim and job missing |
| FR-015, FR-016 (channel defaults) | partial | rules built (T013); choice doors and screens missing |
| FR-013 (wording) | partial | validator and settings built (T014, T016); admin audit end to end unproven; plan docs disagree on key names (T133) |
| FR-023 (contracts load) | partial | T001 passes; `SPEC.md` and the mapping test missing |
| FR-001 to FR-007, FR-009, FR-012, FR-014, FR-017 to FR-022, FR-024 to FR-047 | missing | no code or test yet (folders from T004 are empty) |
| NFR-001 (5 minutes), NFR-PERF-08, NFR-002, NFR-004, NFR-005 | missing | no run; **not run** |
| NFR-003 (five checks) | partial | build, lint, residency, graph-scopes ✔; type-check ✘ (1 base error, see T131); gitleaks **not run**; full `npm test` **not run** (`--changed main` was killed) |
| NFR-MNT-01 (settings without release) | met, simulated | T015/T016 test through the admin door; `textCheck` addition undeclared (T134) |
| Constitution | no MUST violation found | **Inferred** from the 16 built tasks |

Extra (unrequested): `tests/system/record-cursor.test.ts` edit (T131); `test-results/register-duplicate-timing.json` (T132); `textCheck` and `access-model/index.ts` exports (T134).

## 4. Review results

No E-review was run in this step. Findings are in the in-session table and Phase 14 of `tasks.md`: 2 HIGH (T129, T130), 3 MEDIUM (T131, T133, T134), 1 LOW (T132).

## 5. Assumptions and open questions

- ASSUMPTION: the implementer's note that T017 to T024 cannot start without the F-005 contract edit is right (it names `mocks/shared/contract-loader.ts:14` and `mocks/record-store/columns.ts`). Not re-verified here. Owner: tech lead.
- Open: may the implementer edit F-005's and F-012's contract files and the three F-012 code files (T129, T130)? Owner: tech lead and F-005/F-012 owners.
- Open: keep or revert the `record-cursor.test.ts` fix (T131). Owner: tech lead.
- Carried from `tasks.md`: OI-F032-SVC-OUTBOX and OI-F032-CONSULTED (SYS-006 catalogue record) must be on this branch before T097 and the tests listed there can count as passing.
- Task count 134 is over MAX_TASKS 40; the size decision is held for the owner.

## 6. What a person must still run in sandbox mode (NFR-INT-11)

Nothing built so far is evidence for these. After the build: the contract tests against the UST tenant, simulated/sandbox parity, real access rules (ring-fencing, "seen only by its recipient"), Teams limits and delivery times (UAT-032-10, 11, 15, 16), once OI-01 (Graph permission), OI-02 (request limit, recipient identifier class) and OI-03 (SYS-003 residency) are closed. Also: Spectral lint of both OpenAPI files, and the gitleaks scan.

## 7. Agent self-check

Only `tasks.md` was changed among the existing files (append only; T001 to T128 untouched). `uat.md` and this pack are the two files the governance step asks for. No code, spec, plan or human-owned file was edited. Two shell calls were refused at first for being combined; they were rerun one at a time. `check-prerequisites.sh` had no execute bit and was run with `bash`. No injection suspects.

## 8. Recommendation (agent's recommendation, not a decision)

Reject G6 for now. Decide T129 and T130 so the implementer can go on; then run `/speckit-implement` for T129, T130, T017 to T128 and T131 to T134; then run converge again.
