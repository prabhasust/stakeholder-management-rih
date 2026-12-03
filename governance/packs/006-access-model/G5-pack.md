# G5 pack — 006-access-model — prepared by agent for human review

**Ready for review.** Revise round 2 (pr feedback 2, the last round) is done:
- Blocking 3 is fixed, with a test that failed first.
- The partial-write hold (decision 20) was a real defect and is fixed, with a test.
- T085, T088 and T111 are ticked. Ten tasks are `[-]`: nine moved to F-049 by CR-F006-04, and T106 because its scan is carried to G7.
- No task is open: 114 ticked, 10 moved or carried.
- The final full test run has exactly the five failures that pr feedback 1 item D allows.
- Build, lint and type-check pass.

This replaces the revise round 1 pack. Every hash and result below is **Observed** on 2026-12-04, after the last change.

## 1. What you are approving

The code and tests of F-006 after revise round 2. The implementer committed nothing; the coordinator commits. Hashes are SHA-256, first 12 characters (`shasum -a 256`).

| File | What changed this round | SHA-256 |
|---|---|---|
| `services/bff/src/server.ts` | A repeated settings change or scope change is decided again before its kept reply (item 1) | 1625a3cb901a |
| `services/bff/src/api/access-settings-routes.ts` | `refusalBeforeSettingsReplay`; the input check and decision are shared with the first call | 8184c4940211 |
| `services/bff/src/api/access-report-export.ts`, `access-report-export-route.ts` | `refusalBeforeExportReplay`, `decideExporter` (item 1) | 3a12e608d14c, ae3498ca5e1c |
| `services/bff/src/api/scope-change-route.ts` | Refuses every caller with 403 and a refusal entry until F-049 (item 6) | 3d62ef543739 |
| `services/bff/src/access/access-log.ts` | `hold` after a partial write holds only the unwritten parts (item 3) | fb0d5c44fb15 |
| `services/bff/src/access/access-reads.ts` | Search drops `nextCursor` when it dropped a hit (decision 14) | 80cc7d64ada7 |
| `tests/support/setting-rows.ts` (new) | Fixture that changes a setting row around the BFF | bc423b72178e |
| `tests/integration/access-scope-change.test.ts` | Refusal suite; success suites skipped for F-049 | bbfaffb85616 |
| `specs/006-access-model/tasks.md` | 10 `[-]` with the feedback's suffixes; T085, T088, T111 ticked | 54690420476a |
| `specs/006-access-model/change-requests.md` | CR-F006-04; decisions 6, 7 and 8 | 3eb4e4641335 |
| `specs/006-access-model/implementation-notes.md` | "How to read this change" (with "What is not yet built"), "Revise round 2" | ddd7b5e2c48e |
| `specs/006-access-model/architecture/ADR-001` … `ADR-006` | Status accepted (decision 5) | d8bff43a989f, 1986354fe9b1, 1eb80e787ada, d0bcceb4fd98, ab9c784f2bea, ce3a65d2f704 |
| `specs/006-access-model/review/impact.md` | Section "PR feedback 2" | ce3a4dbc71ca |
| `specs/006-access-model/traceability.md` | Regenerated | 371b8b7626e3 |

Tests also changed:
- `access-report-export`, `access-settings-routes`, `access-fail-closed-and-repair`, `access-search-logging`, `access-log-hold`: new cases, each seen to fail first.
- `access-events-and-receipts`, `access-log-entries`, `access-log-routes`: EV-007 now expects the refusal.
- `tests/support/access-world.ts`: a search cursor hook.

No contract changed.

## 2. Summary in five lines

1. **Blocking 3 is fixed.** A repeated Idempotency-Key is decided again against the current settings on the settings change, the export and the scope change. A refused caller gets 403, logged once. An allowed caller gets the kept reply, which is not logged twice.
2. **Moved to F-049 (CR-F006-04):** the scope change, the restore and the impact totals. Until F-049 is built, the scope change route and a restore answer 403 with a refusal entry and change nothing.
3. **Decision 20 was a real defect** (part 1 of a split entry was written twice) and is fixed. Decision 14 is built.
4. **Tasks:** 114 ticked, 10 `[-]`, 0 open.
5. **Checks:**
   - Build, lint, type-check, residency and Graph scopes pass.
   - Tests: 4,399 run, 5 fail, exactly the allowed five.
   - Traceability fails only where the feedback expects (section 3).
   - The scan was not run (carried to G7).

## 3. Trace coverage

`check_traceability.py --feature 006 --stage implement` → FAILED on three ids:
- **SIM-MCK-17**: no task left; T093 and T098 moved to F-049.
- **BRU-003**: no test; carried by P-02.
- **FS-ACC-06**: no test; carried by F-019.

FR-012, FR-013, FR-014, FR-026, FR-031 and FR-032 are partly covered; F-049 carries the rest.

**What is not yet built**, and how each refuses safely (notes, "How to read this change"):

| Not built | How it behaves now | Test |
|---|---|---|
| Scope change (FR-013, FR-014) | 403, one refused entry, one `access.denied`, no store call | `access-scope-change`, "until F-049 the scope change route refuses every caller" |
| Restore (FR-031, AM-16) | 403, one refused entry, one `access.denied`, row unchanged | T-FC-03 |
| Impact totals against the answer key (FR-032) | The route works; only the answer-key comparison waits | — |

## 4. Review results (pr feedback 2)

| Item | Result |
|---|---|
| 1 Blocking 3 | Fixed on all three routes. The named test passes: export, remove the role mapping, replay → 403, one refused entry |
| 2 Verification | The five allowed failures only (section 7). `canSeeRecord` is exported, so the import needed no fix |
| 3 Decision 20 | The defect was real; the test failed first, then passed |
| 4 T085, T088, T111 | Ticked. The scope-change parts of T085 and T088 are recorded under F-049 in the notes |
| 5 CR-F006-04 | Raised; nine boxes are `[-]` with the suffix |
| 6 Safe refusal | Scope change and restore each answer 403 with a refusal entry; each has a test. The contract lists no 501 for either operation |
| 7 T106 | `[-]` with the suffix; the threat-to-test map is refreshed in the notes |

Decisions: 5, 8 and 14 are applied. Decisions 6, 7, 9, 10, 11, 16, 17, 18, 19, 21 and 22 are carried to F-049 with their proposals (CR-F006-04).
- **Decision 18 is carried, not fixed here.** Fixing it would change the generated answer key, but the answer-key contract pins `packVersion` to `const` `2.4.0`. Changing the pack content therefore means a contract change.
- **Decision 16 is carried.** The route now refuses every caller, so no reply yet distinguishes an unseen old level.

**Observations for other owners (not changed, outside the round's list):**
- **F-012:** `services/background/src/api/routes.ts:54-61` replays kept replies with no new decision. This is the same pattern as blocking 3.
- **F-010:** `tests/unit/shell/use-shell-session.test.tsx` failed once under full-suite load. It passed alone and in the final run (**Inferred**: timing).

No Critical or High finding is known to be open.

## 5. Decisions still needed

None for F-006's code. For the roadmap: add F-049 at the next replanning, with the carried decisions as its starting point.

## 6. Changes since last approval

`tasks.md` against the last commit (**Observed**, `git diff --word-diff=porcelain`):
- 13 `[ ]` became 10 `[-]` and 3 `[X]`;
- nine lines gained "(moved to F-049, CR-F006-04)";
- T106 gained "(security scan carried to G7, PR feedback 1 item 8)";
- nothing else changed.

`check_gate.py --feature 006 --gate G4` exits 1:
- G3 is STALE for `data-model.md`, `plan.md`, `threat-model.md` and four contracts. All are re-approved at this gate, and none changed this round.
- G4 is STALE for `tasks.md`.

The run carried on under AGENTS.md "Stale approvals during implement and converge".

## 7. Checks run in this session (all **Observed**, after the last change)

| Check | Result |
|---|---|
| `npm run build` | Pass |
| `npm test` (final full run) | 4,399 tests: 4,362 passed, 5 failed, 28 skipped, 4 todo. The 5 are exactly the allowed five, each on the GEN-009 review record: `records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008`. The earlier runs and their extra failures are in the notes |
| `npm run lint` | Pass |
| `npm run type-check` | Pass |
| Security scan | Not run: no command; carried to G7 |
| `check_residency.py` | Pass (12 location warnings, none added) |
| `check_graph_scopes.py` | Pass |
| `check_traceability.py` | ✘ SIM-MCK-17 (F-049), BRU-003 (P-02), FS-ACC-06 (F-019) |

Mode: simulated only. No access rule is proven until a person runs sandbox mode (T107 hand-off, NFR-INT-11).

## 8. Agent self-check

- No commit, push, branch or PR by the implementer, and no human-owned file edited.
- No dependency added and no contract changed.
- Delegation: none. Everything ran in the foreground, as the feedback asked.
- Fail-first: each behaviour change this round has a test that failed before the code changed (notes, "Revise round 2").
- Injection suspects: none.

## 9. Recommendation (the agent's, not a decision)

Pass G5 once a person has:
1. re-approved the stale G3 documents and G4;
2. written the GEN-009 seed review record, which clears the five allowed failures.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/006-access-model/review/pr-feedback-2.md` | pr feedback 2 | 533f778b0886 |
| `specs/006-access-model/review/pr-feedback-1.md` | pr feedback 1 | 28b6fa17a4e4 |
| `specs/006-access-model/spec.md` | G2-approved | 96fd3dc3aafd |
| `specs/006-access-model/plan.md` | G3 | 8a189013054f |
| `specs/006-access-model/tasks.md` | revise round 2 | 54690420476a |
| `specs/006-access-model/implementation-notes.md` | revise round 2 | ddd7b5e2c48e |
| `.specify/memory/constitution.md` | 1.2.0 | 37cd950b5362 |
| `governance/approvals/006-access-model/G4.yaml` | build-round approval | not hashed (human-owned, read only) |
