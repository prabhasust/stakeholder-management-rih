# G5 pack — 006-access-model — prepared by agent for human review

**Ready for review.** Revise round 3 (pr feedback 3, review pass 3 blocking 1) is done:
- A repeated Idempotency-Key is now decided **before** its body is checked, on the export and the settings change. Four new tests failed first, then passed.
- The stale comments are reworded (item 2).
- The full test run has **no failures**: the GEN-009 review record cleared the five allowed failures of round 2.
- Build, lint and type-check pass.
- Nothing else changed: no task, spec, plan, contract, generator or seed. `npm run generate` was not run.

This replaces the revise round 2 pack. Every hash and result below is **Observed** on 2026-12-04, after the last change.

## 1. What you are approving

The code and tests of F-006 after revise round 3. The implementer committed nothing; the coordinator commits. Hashes are SHA-256, first 12 characters (`shasum -a 256`).

| File | What changed this round | SHA-256 |
|---|---|---|
| `services/bff/src/api/access-report-export.ts` | `refusalBeforeExportReplay` decides first; a refusal for a failed body logs the query as `"unreadable"`. `decideExporter` takes only the logged query | 134ddb675002 |
| `services/bff/src/api/access-settings-routes.ts` | `refusalBeforeSettingsReplay` decides first; `changeRoleDecisionOf` (the role half of `decideSettingsChange`) for input that failed its check | 1c2b838b7c34 |
| `services/bff/src/api/idempotent-replies.ts` | Header comment (item 2) | a0de7cf372e3 |
| `services/bff/src/server.ts` | Comment only | 5d8f63d3b927 |
| `services/bff/src/api/access-report-export-route.ts` | Comments only | defec548e04a |
| `tests/integration/access-report-export.test.ts` | Replay describe: refused repeat with the same body and with an undeclared property; allowed repeat with an undeclared property | f0357108d969 |
| `tests/integration/access-settings-routes.test.ts` | T-SET-10: refused repeat with no If-Match; allowed repeat with no If-Match; shared helpers | f435065d27c0 |
| `specs/006-access-model/implementation-notes.md` | Stale wording fixed (item 2); "Revise round 3" | 8528a64a8334 |
| `specs/006-access-model/review/impact.md` | Section "PR feedback 3" | db1c9d187406 |

`tasks.md` is unchanged (54690420476a). No contract changed.

## 2. Summary in five lines

1. **Blocking 1 is fixed.** On a repeat, the caller's role decision for the route runs against the current settings before the body is checked.
2. **Refused repeat:** 403, one `refused` entry, one `access.denied`, whatever the body. Never the kept CSV page or settings reply.
3. **Allowed repeat:** a body that fails its check gets that 400 (no entry); a valid body gets the kept reply, not logged again.
4. **Tasks:** 114 ticked, 10 `[-]`, 0 open (unchanged).
5. **Checks:** build, lint, type-check, residency and Graph scopes pass; 4,380 tests pass, 0 fail; traceability fails only on the three carried ids; the scan was not run (carried to G7).

## 3. Trace coverage

`check_traceability.py --feature 006 --stage implement` → FAILED on the same three ids as round 2:
- **SIM-MCK-17**: no task left; T093 and T098 moved to F-049.
- **BRU-003**: no test; carried by P-02.
- **FS-ACC-06**: no test; carried by F-019.

FR-008 and FR-015 (this round) are covered by the new tests in section 4. FR-012, FR-013, FR-014, FR-026, FR-031 and FR-032 are partly covered; F-049 carries the rest.

**What is not yet built**, and how each refuses safely (unchanged from round 2):

| Not built | How it behaves now | Test |
|---|---|---|
| Scope change (FR-013, FR-014) | 403, one refused entry, one `access.denied`, no store call | `access-scope-change`, "until F-049 the scope change route refuses every caller" |
| Restore (FR-031, AM-16) | 403, one refused entry, one `access.denied`, row unchanged | T-FC-03 |
| Impact totals against the answer key (FR-032) | The route works; only the answer-key comparison waits | — |

## 4. Review results (pr feedback 3)

| Item | Result |
|---|---|
| 1 Decide before the body check | Fixed on both routes. Fail first (**Observed**): export with an undeclared property `expected 200 to be 403`; settings with no If-Match `expected 200 to be 403`; both allowed-400 cases `expected 200 to be 400`. The same-body cases passed already and are kept. All now pass |
| 1 Tests named by the feedback | Export, remove the reviewer mapping, replay (a) same body, (b) undeclared property → 403, one `export` `refused` entry, one `access.denied`, no CSV. Case (a) logs the period asked; case (b) logs `queryRecord: "unreadable"`. Settings change, remove the role, replay with no If-Match → 403, one `settings-change` `refused` entry, one `access.denied` |
| 2 Stale comments | `idempotent-replies.ts` header and `implementation-notes.md` (the revise round 1 Idempotency-Key bullet, now line 786) reworded. Also reworded, as they said the same: `server.ts`, `access-report-export-route.ts`, notes "How to read this change" 2a and the routes paragraph; round 2's "400 given again" bullet marked superseded |

Decision applied: a refused repeat is logged on every repeat (fail closed). The contract's "is not logged twice" applies to allowed repeats; F-049 aligns the wording (recorded in `review/impact.md`).

**Observations for other owners (unchanged):**
- **F-012:** `services/background/src/api/routes.ts:54-61` replays kept replies with no new decision.

No Critical or High finding is known to be open.

## 5. Decisions still needed

None for F-006's code. For the roadmap: add F-049 at the next replanning, with the carried decisions and the contract wording of section 4.

## 6. Changes since last approval

`tasks.md` is unchanged since revise round 2.

`check_gate.py --feature 006 --gate G4` exits 1, with the same list as round 2:
- G3 is STALE for `data-model.md`, `plan.md`, `threat-model.md` and four contracts. All are re-approved at this gate; none changed this round.
- G4 is STALE for `tasks.md`.

The run carried on under AGENTS.md "Stale approvals during implement and converge".

## 7. Checks run in this session (all **Observed**, after the last change)

| Check | Result |
|---|---|
| `npm run build` | Pass |
| `npm test` (full run, `.sdd-verify/vitest-round3.log`) | 516 files, 4,403 tests: 4,380 passed, **0 failed**, 19 skipped, 4 todo |
| `npm run lint` | Pass |
| `npm run type-check` | Pass |
| Security scan | Not run: no command; carried to G7 |
| `check_residency.py` | Pass (12 location warnings, none added) |
| `check_graph_scopes.py` | Pass |
| `check_traceability.py` | ✘ SIM-MCK-17 (F-049), BRU-003 (P-02), FS-ACC-06 (F-019) |

Mode: simulated only. No access rule is proven until a person runs sandbox mode (T107 hand-off, NFR-INT-11).

## 8. Agent self-check

- No commit, push, branch or PR by the implementer, and no human-owned file edited.
- No dependency added, no contract changed, no generator or seed touched.
- Delegation: none. Everything ran in the foreground, as the feedback asked.
- Fail-first: the four new behaviour tests failed before the code changed (notes, "Revise round 3").
- Injection suspects: none.

## 9. Recommendation (the agent's, not a decision)

Pass G5 once a person has re-approved the stale G3 documents and G4.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/006-access-model/review/pr-feedback-3.md` | pr feedback 3 | 6d53c28abf3d |
| `specs/006-access-model/review/pr-feedback-2.md` | pr feedback 2 | 533f778b0886 |
| `specs/006-access-model/spec.md` | G2-approved | 96fd3dc3aafd |
| `specs/006-access-model/plan.md` | G3 | 8a189013054f |
| `specs/006-access-model/tasks.md` | revise round 2 (unchanged) | 54690420476a |
| `specs/006-access-model/implementation-notes.md` | revise round 3 | 8528a64a8334 |
| `.specify/memory/constitution.md` | 1.2.0 | 37cd950b5362 |
| `governance/approvals/006-access-model/G4.yaml` | build-round approval | not hashed (human-owned, read only) |
